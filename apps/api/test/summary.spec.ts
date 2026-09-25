import os from "node:os";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { NewsBoard, ProfilesPayload, StoryDigest, SummaryModel } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Короткий зміст новини — кнопкою біля неї.
 *
 * Модель і чужі сайти підмінені: справжній `claude` тут не запускається ні
 * разу (див. `setup.ts` — такі прогони вже коштували сотні сесій Opus), а
 * сайтів у тесті не існує. Перевіряється наше: що модель отримує текст і
 * жодного інструмента, що готовий зміст не кличе її вдруге, що замість
 * закритої статті береться обговорення і що платну модель не поставити повз
 * питання.
 */

const claude = vi.hoisted(() => ({ runClaude: vi.fn() }));
vi.mock("../src/contexts/assistant/infrastructure/cli/claude-cli", async (original) => ({
  ...(await original<object>()),
  runClaude: claude.runClaude,
}));

// Хости в тесті вигадані: DNS каже, що всі вони в інтернеті.
vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]),
}));

// Ключ, покладений в оточення цієї машини, не має довести тест до справжнього
// OpenRouter: тут перевіряється саме відмова без ключа.
process.env.OPENROUTER_API_KEY = "";
process.env.GROQ_API_KEY = "";

let api: Api;

const HOUR = 3_600_000;
const at = (ago: number) => FROZEN.getTime() - ago;

const ANSWER = "Про нову відеокарту, вдвічі швидшу за попередню.\n- удвічі швидша в іграх\n- на третину дешевша";

const PARAGRAPH = "Нова відеокарта вдвічі швидша за попередню в іграх і на третину дешевша. ";
const page = (text: string) => `<html><body><nav>меню</nav><article><p>${text}</p></article></body></html>`;

/** Чужі сайти відповідають із цього списку; наш сервер — справжнім шляхом. */
const SITES: Record<string, { status: number; body: string; type?: string }> = {
  "https://blog.example/gpu": { status: 200, body: page(PARAGRAPH.repeat(8)) },
  "https://blog.example/other": { status: 200, body: page(PARAGRAPH.repeat(6)) },
  "https://paywall.example/x": { status: 403, body: "" },
  "https://blocked.example/y": { status: 403, body: "" },
  "https://hacker-news.firebaseio.com/v0/item/2.json": {
    status: 200,
    type: "application/json",
    body: JSON.stringify({ title: "Paywalled story", kids: [21] }),
  },
  "https://hacker-news.firebaseio.com/v0/item/21.json": {
    status: 200,
    type: "application/json",
    body: JSON.stringify({
      text:
        "Суть статті: компанія випустила відеокарту, вдвічі швидшу за попередню, і вона дешевша. " +
        "У тестах вона тримає 4K у більшості ігор, а живлення їй треба менше, ніж торішній.",
    }),
  },
};

function sites() {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith(api.base)) return real(input as never, init);
    const site = SITES[url];
    return Promise.resolve(
      site
        ? new Response(site.body || null, {
            status: site.status,
            headers: { "content-type": site.type ?? "text/html; charset=utf-8" },
          })
        : new Response("нема", { status: 404 }),
    );
  });
}

const answer = (result: string) => ({
  result,
  costUsd: 0.0012,
  durationMs: 1500,
  sessionId: null,
  numTurns: 1,
  usage: { input: 900, output: 60, cacheWrite: 0, cacheRead: 0 },
  model: "claude-haiku-4-5",
});

const summarize = (id: string, body: unknown = {}) =>
  api.send("POST", `/api/news/stories/${encodeURIComponent(id)}/summary`, body);

const board = async (): Promise<NewsBoard> => (await api.ask("/api/news?status=all")).body as NewsBoard;

beforeAll(async () => {
  api = await startApi((sqlite) => {
    // Каналів немає: стрічка без власника, як до першого підключення.
    sqlite
      .prepare("INSERT INTO news_sources (id, kind, title, url, added_at) VALUES (?, ?, ?, ?, ?)")
      .run("hn", "hn", "Hacker News", "", at(9 * 24 * HOUR));
    sqlite
      .prepare("INSERT INTO news_follows (owner, source_id, enabled, added_at) VALUES ('', ?, 1, ?)")
      .run("hn", at(9 * 24 * HOUR));
    const story = sqlite.prepare(
      `INSERT INTO news_stories (id, source_id, title, url, discussion, published_at, first_seen, seen_at, score)
       VALUES (?, 'hn', ?, ?, ?, ?, ?, ?, 100)`,
    );
    story.run("hn:1", "Нова відеокарта", "https://blog.example/gpu", "https://news.ycombinator.com/item?id=1", at(2 * HOUR), at(2 * HOUR), at(HOUR));
    story.run("hn:2", "За пейволом", "https://paywall.example/x", "https://news.ycombinator.com/item?id=2", at(3 * HOUR), at(3 * HOUR), at(HOUR));
    story.run("hn:3", "Сайт не пускає", "https://blocked.example/y", null, at(4 * HOUR), at(4 * HOUR), at(HOUR));
    story.run("hn:4", "Ще одна", "https://blog.example/other", null, at(5 * HOUR), at(5 * HOUR), at(HOUR));
  });
  // Каталог моделей збирається при першому зверненні, і це секунди — нехай
  // вони підуть тут, а не в межах першого тесту.
  await api.ask("/api/news/summary-model");
}, 60_000);

beforeEach(() => {
  sites();
  claude.runClaude.mockReset();
  claude.runClaude.mockResolvedValue(answer(ANSWER));
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await api?.close();
});

describe("короткий зміст", () => {
  it("складається зі статті — моделлю без жодного інструмента", async () => {
    const res = await summarize("hn:1");
    expect(res.status).toBe(200);

    const { summary, fit, fitNote } = res.body as StoryDigest;
    // Каналів у цій базі немає — оцінювати нема під що, і про це сказано словами.
    expect(fit).toBeNull();
    expect(fitNote).toMatch(/каналу немає/);
    expect(summary).toMatchObject({
      gist: "Про нову відеокарту, вдвічі швидшу за попередню.",
      points: ["удвічі швидша в іграх", "на третину дешевша"],
      basis: "article",
      sourceUrl: "https://blog.example/gpu",
      provider: "anthropic",
      model: "haiku",
      modelTitle: "Haiku 4.5",
      costUsd: 0.0012,
    });

    expect(claude.runClaude).toHaveBeenCalledTimes(1);
    const opts = claude.runClaude.mock.calls[0]![0] as {
      prompt: string;
      tools?: string[];
      settings?: Record<string, unknown>;
      model: string;
      effort?: string;
      cwd: string;
    };
    // Чужий текст у промпті — і жодного інструмента, яким його можна було б «виконати».
    expect(opts.tools).toEqual([]);
    expect(opts.model).toBe("haiku");
    // Без розширених міркувань: на переказі вони давали хвилину очікування.
    expect(opts.settings).toEqual({ alwaysThinkingEnabled: false });
    expect(opts.effort).toBeUndefined();
    // Не тека відео-аппи: її CLAUDE.md до переказу новин стосунку не має.
    expect(opts.cwd).toBe(os.tmpdir());
    expect(opts.prompt).toContain("<page>");
    expect(opts.prompt).not.toMatch(/FIT/);
    expect(opts.prompt).toContain("Нова відеокарта вдвічі швидша");
    expect(opts.prompt).not.toContain("меню");
  });

  it("удруге — готовий із бази, без нового виклику", async () => {
    const res = await summarize("hn:1");
    expect(res.status).toBe(200);
    expect((res.body as StoryDigest).summary.gist).toMatch(/^Про нову відеокарту/);
    expect(claude.runClaude).not.toHaveBeenCalled();
  });

  it("стрічка віддає готовий зміст разом із новиною", async () => {
    const stories = (await board()).stories;
    expect(stories.find((s) => s.id === "hn:1")?.summary?.gist).toMatch(/^Про нову відеокарту/);
    expect(stories.find((s) => s.id === "hn:4")?.summary).toBeNull();
  });

  it("«скласти заново» кличе модель ще раз і перекриває старий", async () => {
    claude.runClaude.mockResolvedValue(answer("Інакше сказано.\n- пункт"));
    const res = await summarize("hn:1", { force: true });
    expect((res.body as StoryDigest).summary.gist).toBe("Інакше сказано.");
    expect(claude.runClaude).toHaveBeenCalledTimes(1);
    expect(((await summarize("hn:1")).body as StoryDigest).summary.gist).toBe("Інакше сказано.");
  });

  it("стаття закрита — зміст з обговорення на Hacker News", async () => {
    const res = await summarize("hn:2");
    expect(res.status).toBe(200);
    expect((res.body as StoryDigest).summary).toMatchObject({
      basis: "discussion",
      sourceUrl: "https://news.ycombinator.com/item?id=2",
    });
    const prompt = (claude.runClaude.mock.calls[0]![0] as { prompt: string }).prompt;
    expect(prompt).toMatch(/discussion thread/);
    expect(prompt).toContain("компанія випустила відеокарту");
  });

  it("стаття закрита й обговорення немає — відмова з причиною, модель не кличеться", async () => {
    const res = await summarize("hn:3");
    expect(res.status).toBe(502);
    expect((res.body as { error: string }).error).toMatch(/не вдалося прочитати статтю: blocked\.example .*403/);
    expect(claude.runClaude).not.toHaveBeenCalled();
  });

  it("новини немає — 404", async () => {
    const res = await summarize("hn:nope");
    expect(res.status).toBe(404);
  });

  it("дві кнопки на ту саму новину — один виклик моделі", async () => {
    let release: (value: unknown) => void = () => {};
    claude.runClaude.mockImplementation(() => new Promise((resolve) => (release = resolve)));

    const first = summarize("hn:4");
    const second = summarize("hn:4");
    await vi.waitFor(() => expect(claude.runClaude).toHaveBeenCalledTimes(1));
    release(answer(ANSWER));

    const [a, b] = await Promise.all([first, second]);
    expect(a.status).toBe(200);
    expect(b.body).toEqual(a.body);
    expect(claude.runClaude).toHaveBeenCalledTimes(1);
  });

  it("ліміт моделі — словами, і нічого не зберігається", async () => {
    claude.runClaude.mockRejectedValue(new Error("Claude usage limit reached; resets 3pm"));
    const res = await summarize("hn:4", { force: true });
    expect(res.status).toBe(502);
    expect((res.body as { error: string }).error).toMatch(/^ліміт моделі/);
    // Старий зміст на місці: невдала спроба його не затерла.
    expect((await summarize("hn:4")).status).toBe(200);
  });

  it("порожня відповідь моделі — відмова, а не порожній зміст", async () => {
    claude.runClaude.mockResolvedValue(answer("   "));
    const res = await summarize("hn:4", { force: true });
    expect(res.status).toBe(502);
    expect((res.body as { error: string }).error).toMatch(/порожнім/);
  });
});

describe("модель короткого змісту", () => {
  let models: ProfilesPayload["models"];

  beforeAll(async () => {
    models = ((await api.ask("/api/defaults")).body as ProfilesPayload).models;
  });

  const choose = (body: unknown) => api.send("PATCH", "/api/news/summary-model", body);

  it("типово — Haiku по підписці", async () => {
    const res = await api.ask("/api/news/summary-model");
    expect(res.body).toEqual({ provider: "anthropic", model: "haiku", title: "Haiku 4.5" });
  });

  it("платна модель без підтвердження не ставиться, з підтвердженням — так", async () => {
    const paid = models.find((m) => m.provider === "openrouter" && m.confirm && !m.unavailable);
    expect(paid, "у знімку каталогу немає платної моделі OpenRouter").toBeTruthy();

    const refused = await choose({ provider: "openrouter", model: paid!.id });
    expect(refused.status).toBe(409);
    expect((refused.body as { error: string }).error).toMatch(/платна модель/);

    const taken = await choose({ provider: "openrouter", model: paid!.id, confirmPaid: true });
    expect(taken.status).toBe(200);
    expect((await api.ask("/api/news/summary-model")).body).toMatchObject({
      provider: "openrouter",
      model: paid!.id,
    });
  });

  it("без ключа провайдера зміст не складається — і сказано чому", async () => {
    const res = await summarize("hn:4", { force: true });
    expect(res.status).toBe(409);
    expect((res.body as { error: string }).error).toMatch(/немає ключа OpenRouter/);
    expect(claude.runClaude).not.toHaveBeenCalled();
  });

  it("незнайома модель чи провайдер — 400", async () => {
    expect((await choose({ provider: "anthropic", model: "no-such-model" })).status).toBe(400);
    expect((await choose({ provider: "openai", model: "gpt" })).status).toBe(400);
    expect((await choose({ provider: "anthropic" })).status).toBe(400);
  });

  it("модель підписки ставиться без питань — і зміст знову складається", async () => {
    const res = await choose({ provider: "anthropic", model: "sonnet" });
    expect(res.status).toBe(200);
    expect(res.body as SummaryModel).toEqual({ provider: "anthropic", model: "sonnet", title: "Sonnet 5" });

    expect(((await summarize("hn:4", { force: true })).body as StoryDigest).summary).toMatchObject({
      model: "sonnet",
      modelTitle: "Sonnet 5",
    });
    expect((claude.runClaude.mock.calls[0]![0] as { model: string }).model).toBe("sonnet");
  });
});
