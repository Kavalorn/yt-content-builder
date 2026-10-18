import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { NewsBoard, StoryDigest } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { ClaudeCodeCli } from "../src/contexts/assistant/infrastructure/claude-code/claude-code.cli";
import { startApi, type Api } from "./harness";

/**
 * Наскільки новина пасує каналу — у кожного каналу своя оцінка.
 *
 * Два наші канали в різних нішах читають ту саму новину. Зміст статті в них
 * спільний і складається раз, а оцінка — своя: для каналу про локальні
 * ШІ-моделі стаття про нову модель — готова тема, для кулінарного — ні.
 *
 * Модель і сайт підмінені, як і в `summary.spec.ts`: справжній `claude` тут
 * не запускається ні разу.
 */

const claude = { run: vi.fn() };
const fakeClaude = { provide: ClaudeCodeCli, useValue: { run: claude.run, isBusy: () => false } };

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]),
}));

let api: Api;

const AI = "UC-fit-ai-aaaaaaaaaaaaaaaa";
const FOOD = "UC-fit-food-bbbbbbbbbbbbbb";
const HOUR = 3_600_000;
const at = (ago: number) => FROZEN.getTime() - ago;

const ARTICLE = `<html><body><article><p>${"Вийшла нова локальна модель, яка працює на ноутбуці без відеокарти. ".repeat(8)}</p></article></body></html>`;

let pageHits = 0;
function sites() {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith(api.base)) return real(input as never, init);
    if (url.startsWith("https://blog.example/")) {
      pageHits += 1;
      return Promise.resolve(new Response(ARTICLE, { status: 200, headers: { "content-type": "text/html" } }));
    }
    return Promise.resolve(new Response("нема", { status: 404 }));
  });
}

const answer = (result: string) => ({
  result,
  costUsd: 0.001,
  durationMs: 900,
  sessionId: null,
  numTurns: 1,
  usage: { input: 900, output: 60, cacheWrite: 0, cacheRead: 0 },
  model: "claude-haiku-4-5",
});

/** Модель: на статтю — оцінка й зміст, на готовий зміст — лише оцінка. */
function model(full: string, rate: string) {
  claude.run.mockImplementation(async (opts: { prompt: string }) =>
    answer(opts.prompt.includes("<story>") ? rate : full),
  );
}

const promptOf = (call = 0) => (claude.run.mock.calls[call]![0] as { prompt: string }).prompt;

const summarize = async (id: string, owner: string, body: object = {}) => {
  const res = await api.send("POST", `/api/news/stories/${encodeURIComponent(id)}/summary`, { owner, ...body });
  return { status: res.status, digest: res.body as StoryDigest };
};

const storyOn = async (owner: string, id: string) =>
  ((await api.ask(`/api/news?owner=${owner}`)).body as NewsBoard).stories.find((s) => s.id === id)!;

const fitOn = async (owner: string, id: string) => (await storyOn(owner, id)).fit ?? null;

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const channel = sqlite.prepare("INSERT INTO youtube_channels (id, title, added_at, niche) VALUES (?, ?, ?, ?)");
    channel.run(AI, "DevLogic", at(30 * 24 * HOUR), "локальні ШІ-моделі й інструменти для розробників");
    channel.run(FOOD, "Кухня за 10 хвилин", at(30 * 24 * HOUR), "кулінарія: швидкі домашні рецепти");
    sqlite.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('youtube_active_channel', ?)").run(AI);

    // Власні відео каналу про ШІ — мірило його тематики поруч із нішею.
    const video = sqlite.prepare(
      `INSERT INTO channel_videos (id, title, published_at, first_seen, seen_at, channel_id) VALUES (?, ?, ?, ?, ?, ?)`,
    );
    video.run("v1", "Запустив Qwen локально на ноутбуці", at(3 * 24 * HOUR), at(3 * 24 * HOUR), at(HOUR), AI);
    video.run("v2", "Cursor проти Claude Code: хто пише краще", at(9 * 24 * HOUR), at(9 * 24 * HOUR), at(HOUR), AI);

    sqlite
      .prepare("INSERT INTO news_sources (id, kind, title, url, added_at) VALUES ('hn', 'hn', 'Hacker News', '', ?)")
      .run(at(9 * 24 * HOUR));
    const follow = sqlite.prepare("INSERT INTO news_follows (owner, source_id, enabled, added_at) VALUES (?, 'hn', 1, ?)");
    follow.run(AI, at(9 * 24 * HOUR));
    follow.run(FOOD, at(9 * 24 * HOUR));

    const story = sqlite.prepare(
      `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at, score)
       VALUES (?, 'hn', ?, ?, ?, ?, ?, 300)`,
    );
    story.run("hn:1", "Local model runs on a laptop CPU", "https://blog.example/llm", at(2 * HOUR), at(2 * HOUR), at(HOUR));
    story.run("hn:2", "Another local model", "https://blog.example/other", at(3 * HOUR), at(3 * HOUR), at(HOUR));
  }, [fakeClaude]);
  await api.ask("/api/news/summary-model");
}, 60_000);

beforeEach(() => {
  sites();
  pageHits = 0;
  claude.run.mockReset();
  model(
    "FIT: 9 | нова локальна модель — рівно тема каналу\nVIRAL: 7 | помітний реліз для розробників\nACCESS: now | ваги на Hugging Face\nПро нову локальну модель для ноутбука.\n- працює без відеокарти",
    "FIT: 1 | про ШІ, а канал — про кулінарію\nVIRAL: 7 | помітний реліз для розробників\nACCESS: now | ваги на Hugging Face",
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await api?.close();
});

describe("оцінка під канал", () => {
  it("складається разом зі змістом — одним викликом, з нішею й відео каналу", async () => {
    const { status, digest } = await summarize("hn:1", AI);
    expect(status).toBe(200);
    expect(digest.fit).toMatchObject({
      score: 9,
      why: "нова локальна модель — рівно тема каналу",
      viral: { score: 7, why: "помітний реліз для розробників" },
      access: { kind: "now", how: "ваги на Hugging Face" },
      modelTitle: "Haiku 4.5",
    });
    expect(digest.fitNote).toBeNull();
    expect(digest.summary.gist).toBe("Про нову локальну модель для ноутбука.");
    // Рядки оцінок у спільний зміст не потрапили.
    expect(digest.summary.points).toEqual(["працює без відеокарти"]);

    expect(claude.run).toHaveBeenCalledTimes(1);
    const prompt = promptOf();
    expect(prompt).toContain("Channel: DevLogic");
    expect(prompt).toContain("Its topic, in the owner's words: локальні ШІ-моделі");
    expect(prompt).toContain("- Запустив Qwen локально на ноутбуці");
    expect(prompt).toContain("<page>");
    expect(prompt).toContain("VIRAL: <0-10>");
    expect(prompt).toContain("ACCESS: <now|announced|rumor|none>");
    // Вірусність бачить і те, скільки уваги новина вже зібрала.
    expect(prompt).toContain("Published 2 hours ago; so far in the feed: score 300.");
  });

  it("стрічка показує оцінку лише своєму каналу; зміст — усім", async () => {
    expect(await fitOn(AI, "hn:1")).toMatchObject({ score: 9 });

    const food = ((await api.ask(`/api/news?owner=${FOOD}&status=all`)).body as NewsBoard).stories;
    const story = food.find((s) => s.id === "hn:1");
    expect(story?.summary?.gist).toBe("Про нову локальну модель для ноутбука.");
    expect(story?.fit).toBeNull();
  });

  it("інший канал — лише оцінка готового змісту: статтю вдруге не читаємо", async () => {
    const { digest } = await summarize("hn:1", FOOD);
    expect(digest.fit).toMatchObject({ score: 1, why: "про ШІ, а канал — про кулінарію" });
    expect(digest.summary.gist).toBe("Про нову локальну модель для ноутбука.");

    expect(pageHits).toBe(0);
    expect(claude.run).toHaveBeenCalledTimes(1);
    const prompt = promptOf();
    expect(prompt).toContain("<story>");
    expect(prompt).not.toContain("<page>");
    expect(prompt).toContain("кулінарія: швидкі домашні рецепти");
    // Оцінка першого каналу в зміст не протекла: він спільний.
    expect(prompt).not.toMatch(/FIT: 9/);

    expect(await fitOn(FOOD, "hn:1")).toMatchObject({ score: 1 });
    expect(await fitOn(AI, "hn:1")).toMatchObject({ score: 9 });
  });

  it("готові зміст і оцінка — без жодного виклику", async () => {
    const { digest } = await summarize("hn:1", FOOD);
    expect(digest.fit?.score).toBe(1);
    expect(digest.fit?.viral?.score).toBe(7);
    expect(digest.fit?.access?.kind).toBe("now");
    expect(claude.run).not.toHaveBeenCalled();
  });

  it("оцінка, зроблена ще до вірусності, — кнопка дораховує її коротким викликом, статтю не читає", async () => {
    api.sqlite.prepare("UPDATE news_fits SET viral = NULL, viral_why = NULL WHERE owner = ? AND story_id = 'hn:1'").run(FOOD);
    expect((await fitOn(FOOD, "hn:1"))?.viral).toBeNull();

    const { digest } = await summarize("hn:1", FOOD);
    expect(digest.fit).toMatchObject({ score: 1, viral: { score: 7 } });
    expect(claude.run).toHaveBeenCalledTimes(1);
    expect(promptOf()).toContain("<story>");
    expect(pageHits).toBe(0);
    expect((await fitOn(FOOD, "hn:1"))?.viral).toEqual({ score: 7, why: "помітний реліз для розробників" });
  });

  it("оцінка, зроблена ще до доступності, — так само дораховується коротким викликом", async () => {
    api.sqlite.prepare("UPDATE news_fits SET access = NULL, access_how = NULL WHERE owner = ? AND story_id = 'hn:1'").run(FOOD);
    expect((await fitOn(FOOD, "hn:1"))?.access).toBeNull();

    const { digest } = await summarize("hn:1", FOOD);
    expect(digest.fit?.access).toEqual({ kind: "now", how: "ваги на Hugging Face" });
    expect(claude.run).toHaveBeenCalledTimes(1);
    expect(pageHits).toBe(0);
  });

  it("незнайомий вид доступності в базі — як не оцінено, а не падіння стрічки", async () => {
    api.sqlite.prepare("UPDATE news_fits SET access = 'someday' WHERE owner = ? AND story_id = 'hn:1'").run(FOOD);
    expect((await fitOn(FOOD, "hn:1"))?.access).toBeNull();
    api.sqlite.prepare("UPDATE news_fits SET access = 'now' WHERE owner = ? AND story_id = 'hn:1'").run(FOOD);
  });

  it("переписали нішу — стара оцінка зникає зі стрічки, а наступне відкриття переоцінює", async () => {
    api.sqlite.prepare("UPDATE youtube_channels SET niche = ? WHERE id = ?").run("новини кулінарних технологій", FOOD);
    expect(await fitOn(FOOD, "hn:1")).toBeNull();

    model("не має кликатись", "FIT: 3 | техніка для кухні — далеко від ШІ-моделей\nVIRAL: 4 | нішева новинка\nACCESS: now | API");
    const { digest } = await summarize("hn:1", FOOD);
    expect(digest.fit).toMatchObject({ score: 3 });
    expect(promptOf()).toContain("новини кулінарних технологій");
    expect(pageHits).toBe(0);
    expect(await fitOn(FOOD, "hn:1")).toMatchObject({ score: 3 });
  });

  it("стрічка каже, чи є під що оцінювати: без ніші й відео — ні", async () => {
    const BLANK = "UC-fit-blank-ccccccccccccc";
    api.sqlite
      .prepare("INSERT INTO youtube_channels (id, title, added_at, niche) VALUES (?, ?, ?, '')")
      .run(BLANK, "Порожній", at(HOUR));

    expect(((await api.ask(`/api/news?owner=${AI}`)).body as NewsBoard).rateable).toBe(true);
    expect(((await api.ask(`/api/news?owner=${BLANK}`)).body as NewsBoard).rateable).toBe(false);
  });

  it("порядок за оцінкою — по всій стрічці, без оцінки в кінці; порядок завжди один", async () => {
    // hn:1 оцінена на 9, hn:2 — ще ні. Сторінка з одної новини: оцінки шукаються не лише на ній.
    const first = async (query: string) =>
      ((await api.ask(`/api/news?owner=${AI}&limit=1&${query}`)).body as NewsBoard).stories.map((s) => s.id);
    expect(await first("sort=fit")).toEqual(["hn:1"]);
    expect(await first("sort=fit&dir=asc")).toEqual(["hn:1"]);
    expect(await first("sort=fresh")).toEqual(["hn:1"]);
    expect(await first("sort=fresh&dir=asc")).toEqual(["hn:2"]);
    // Ланцюжка більше немає: кілька ключів через кому — не порядок, тож за замовчуванням.
    expect(await first("sort=fit,fresh&dir=desc,asc")).toEqual(await first(""));
  });

  it("відбір за оцінкою: від числа — лише оцінені не нижче, `none` — лише неоцінені", async () => {
    const all = async (query: string) => {
      const board = (await api.ask(`/api/news?owner=${AI}&${query}`)).body as NewsBoard;
      return { ids: board.stories.map((s) => s.id), total: board.page.total };
    };
    expect(await all("fit=9")).toEqual({ ids: ["hn:1"], total: 1 });
    expect(await all("fit=10")).toEqual({ ids: [], total: 0 });
    expect(await all("fit=none")).toEqual({ ids: ["hn:2"], total: 1 });
    // Поруч з іншими фільтрами — разом, а не замість.
    expect((await all("fit=9&q=another")).ids).toEqual([]);
  });

  it("модель не дала оцінки — зміст є, а про оцінку сказано словами", async () => {
    model("Про ще одну локальну модель.\n- і все", "не має кликатись");
    const { status, digest } = await summarize("hn:2", AI);
    expect(status).toBe(200);
    expect(digest.summary.gist).toBe("Про ще одну локальну модель.");
    expect(digest.fit).toBeNull();
    expect(digest.fitNote).toMatch(/не дала оцінки/);
  });

  it("«заново» перескладає й зміст, і всі оцінки", async () => {
    model(
      "FIT: 6 | уже не новина\nVIRAL: 2 | про це вже всі написали\nACCESS: announced | лише лист очікування\nІнакше сказано.\n- пункт",
      "не має кликатись",
    );
    const { digest } = await summarize("hn:1", AI, { force: true });
    expect(digest.summary.gist).toBe("Інакше сказано.");
    expect(digest.fit).toMatchObject({
      score: 6,
      viral: { score: 2, why: "про це вже всі написали" },
      access: { kind: "announced", how: "лише лист очікування" },
    });
    expect(pageHits).toBe(1);
    // Оцінка другого каналу своя й лишається, як була.
    expect(await fitOn(FOOD, "hn:1")).toMatchObject({ score: 3, viral: { score: 4 }, access: { kind: "now" } });
  });

  it("модель дала оцінку під канал, а решти — ні: оцінка лежить, чого бракує — сказано словами", async () => {
    model("FIT: 6 | уже не новина\nІнакше сказано.\n- пункт", "не має кликатись");
    const { digest } = await summarize("hn:1", AI, { force: true });
    expect(digest.fit).toMatchObject({ score: 6, viral: null, access: null });
    expect(digest.fitNote).toMatch(/не дала вірусності й доступності/);

    model("FIT: 6 | уже не новина\nVIRAL: 3 | мало кому цікаво\nІнакше сказано.\n- пункт", "не має кликатись");
    expect((await summarize("hn:1", AI, { force: true })).digest.fitNote).toMatch(/не дала доступності/);
  });
});

describe("невдала спроба", () => {
  it("помилка лягає в стрічку каналу, що просив, і лежить, доки наступна спроба не вдасться", async () => {
    claude.run.mockRejectedValueOnce(new Error("ліміт вичерпано до 15:00"));
    const failed = await summarize("hn:2", AI);
    expect(failed.status).toBeGreaterThanOrEqual(400);

    const story = await storyOn(AI, "hn:2");
    expect(story.summaryError?.message).toContain("ліміт вичерпано до 15:00");
    expect(story.summaryError?.at).toBe(FROZEN.getTime());
    // Інший канал цієї спроби не робив.
    expect((await storyOn(FOOD, "hn:2")).summaryError).toBeNull();

    expect((await summarize("hn:2", AI)).status).toBe(200);
    expect((await storyOn(AI, "hn:2")).summaryError).toBeNull();
  });
});
