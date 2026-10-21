import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PeopleAdded, PeopleBoard, PeopleSweepResult } from "@ycb/contracts";
import { STARTER_PEOPLE } from "../src/contexts/research/application/people/people-accounts.service";
import { ClaudeCodeCli } from "../src/contexts/assistant/infrastructure/claude-code/claude-code.cli";
import { ArticleReader } from "../src/contexts/research/infrastructure/news/article.reader";
import { X_PAGES } from "../src/contexts/research/infrastructure/people/x/x-profile.fixture";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Люди: у кожного каналу свій список, а людина й її пости — спільні.
 *
 * X підмінений справжніми сторінками з фікстури: перевіряється не X, а те, що
 * ми в нього питаємо, що кладемо в стрічку й як переживаємо відмову.
 */

let api: Api;

const A = "UC-people-aaaaaaaaaaaaaaa";
const B = "UC-people-bbbbbbbbbbbbbbb";
const DAY = 86_400_000;

/**
 * Модель перекладу — підставна: справжній `claude` тут не запускається ні
 * разу (див. `setup.ts`). Модель за замовчуванням — Haiku через Claude Code.
 */
const claude = { run: vi.fn() };
const fakeClaude = { provide: ClaudeCodeCli, useValue: { run: claude.run, isBusy: () => false } };
const answer = (result: string) => ({
  result,
  costUsd: 0,
  durationMs: 900,
  sessionId: null,
  numTurns: 1,
  usage: { input: 400, output: 80, cacheWrite: 0, cacheRead: 0 },
  model: "claude-haiku-4-5",
});

/** Кого X «знає»: решта — 404, `busy` — 429. */
const PAGES: Record<string, string> = X_PAGES;
const asked: string[] = [];

const board = async (owner: string, query = ""): Promise<PeopleBoard> =>
  (await api.ask(`/api/people?owner=${owner}${query}`)).body as PeopleBoard;

beforeAll(async () => {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname !== "x.com") return real(input as never, init);
    const handle = decodeURIComponent(url.pathname.slice(1));
    asked.push(handle);
    if (handle === "busy") return Promise.resolve(new Response("Rate limit exceeded", { status: 429 }));
    const html = PAGES[handle];
    return Promise.resolve(
      html
        ? new Response(html, { headers: { "content-type": "text/html" } })
        : new Response("<title>User Profile Not Found - X | 404 Error</title>", { status: 404 }),
    );
  });

  api = await startApi((sqlite) => {
    const channel = sqlite.prepare(
      `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at, video_app, client_id)
       VALUES (?, ?, '{}', '', ?, ?, NULL, NULL)`,
    );
    channel.run(A, "Про ШІ", FROZEN.getTime() - 10 * DAY, FROZEN.getTime() - 10 * DAY);
    channel.run(B, "Про код", FROZEN.getTime() - 5 * DAY, FROZEN.getTime() - 5 * DAY);
  }, [fakeClaude]);
});

afterAll(async () => {
  await api.close();
  vi.restoreAllMocks();
});

beforeEach(() => {
  asked.length = 0;
  claude.run.mockReset();
});

describe("список людей", () => {
  it("у нового каналу порожньо", async () => {
    const empty = await board(A);
    expect(empty.accounts).toEqual([]);
    expect(empty.posts).toEqual([]);
    expect(empty.sweep.last).toBeNull();
  });

  it("додається за @ім'ям — профіль читається одразу, пости вже в стрічці", async () => {
    const res = await api.send("POST", "/api/people/accounts", { handle: "@karpathy", owner: A });
    expect(res).toEqual({ status: 200, body: { id: "x:karpathy" } });
    expect(asked).toEqual(["karpathy"]);

    const feed = await board(A);
    expect(feed.accounts).toEqual([
      expect.objectContaining({
        id: "x:karpathy",
        handle: "karpathy",
        name: "Andrej Karpathy",
        url: "https://x.com/karpathy",
        enabled: true,
        error: null,
        fresh: 3,
      }),
    ]);
    expect(feed.posts.map((p) => p.id)).toEqual(["x:2109361546505966046", "x:2105909609487872075", "x:2105819303471976479"]);
    expect(feed.posts[0]).toMatchObject({ handle: "karpathy", pinned: false, quote: { handle: "karpathy" } });
    expect(feed.posts[2]!.media).toHaveLength(1);
  });

  it("сусідній канал цього не бачить", async () => {
    expect((await board(B)).accounts).toEqual([]);
  });

  it("неіснуючий акаунт і не-акаунт — відмова, у списку нікого не додалось", async () => {
    const missing = await api.send("POST", "/api/people/accounts", { handle: "https://x.com/nobody_here", owner: A });
    expect(missing).toEqual({ status: 400, body: expect.objectContaining({ error: "на X немає @nobody_here" }) });

    const nonsense = await api.send("POST", "/api/people/accounts", { handle: "two words", owner: A });
    expect(nonsense.status).toBe(400);

    expect((await board(A)).accounts.map((a) => a.id)).toEqual(["x:karpathy"]);
  });

  it("X обмежив запити — 429, щоб інтерфейс сказав «пізніше»", async () => {
    const res = await api.send("POST", "/api/people/accounts", { handle: "busy", owner: A });
    expect(res.status).toBe(429);
  });

  it("стартовий список: відомих додано, решта — поіменно в проблемах; свіжого не перечитуємо", async () => {
    const res = await api.send("POST", "/api/people/starter", { owner: B });
    const added = res.body as PeopleAdded;
    // З фікстури X «знає» лише karpathy зі стартового списку.
    expect(added.added).toBe(1);
    expect(added.problems).toEqual(
      STARTER_PEOPLE.filter((p) => p.handle !== "karpathy").map(({ handle: h }) => `@${h}: на X немає @${h}`),
    );
    // karpathy щойно прочитаний для каналу A — вдруге не питаємо.
    expect(asked).not.toContain("karpathy");
    const [karpathy] = (await board(B)).accounts;
    expect(karpathy).toMatchObject({ id: "x:karpathy", note: expect.stringContaining("Eureka Labs") });
  });

  it("за посиланням на профіль чи пост — береться автор", async () => {
    await api.send("POST", "/api/people/accounts", { handle: "https://x.com/simonw", owner: B });
    await api.send("POST", "/api/people/accounts", {
      handle: "https://twitter.com/fchollet/status/2051370269445615965",
      owner: B,
    });
    expect(asked).toEqual(["simonw", "fchollet"]);
  });

  it("список — за кількістю читачів, найвідоміші вгорі", async () => {
    const { accounts } = await board(B);
    // karpathy 4,4 млн, fchollet 748 тис., simonw 240 тис. — хоч додано simonw раніше.
    expect(accounts.map((a) => a.id)).toEqual(["x:karpathy", "x:fchollet", "x:simonw"]);
    const followers = accounts.map((a) => a.followers ?? 0);
    expect(followers).toEqual([...followers].sort((x, y) => y - x));
  });
});

describe("зноски", () => {
  const note = async (owner: string, id: string) =>
    (await board(owner)).accounts.find((a) => a.id === id)?.note ?? null;

  it("додати, виправити, прибрати", async () => {
    const patch = (value: unknown) => api.send("PATCH", "/api/people/accounts/x%3Asimonw", { note: value, owner: B });

    expect((await patch("  Автор Datasette  ")).status).toBe(200);
    expect(await note(B, "x:simonw")).toBe("Автор Datasette");

    await patch("Автор Datasette і співавтор Django");
    expect(await note(B, "x:simonw")).toBe("Автор Datasette і співавтор Django");

    await patch(null);
    expect(await note(B, "x:simonw")).toBeNull();
    await patch("знову");
    await patch("   ");
    expect(await note(B, "x:simonw")).toBeNull();
  });

  it("спільна для каналів, як і сама людина; список зноску рукою не переписує", async () => {
    await api.send("PATCH", "/api/people/accounts/x%3Akarpathy", { note: "своя", owner: B });
    expect(await note(A, "x:karpathy")).toBe("своя");
    await api.send("POST", "/api/people/starter", { owner: B });
    expect(await note(B, "x:karpathy")).toBe("своя");
  });

  it("чужій людині й задовгій зносці — відмова; перемикач і зноска разом — обидва", async () => {
    const foreign = await api.send("PATCH", "/api/people/accounts/x%3Asimonw", { note: "x", owner: A });
    expect(foreign.status).toBe(404);
    const long = await api.send("PATCH", "/api/people/accounts/x%3Asimonw", { note: "я".repeat(601), owner: B });
    expect(long.status).toBe(400);
    const empty = await api.send("PATCH", "/api/people/accounts/x%3Asimonw", { owner: B });
    expect(empty.status).toBe(400);

    await api.send("PATCH", "/api/people/accounts/x%3Asimonw", { note: "обидва", enabled: false, owner: B });
    expect((await board(B)).accounts.find((a) => a.id === "x:simonw")).toMatchObject({ note: "обидва", enabled: false });
    await api.send("PATCH", "/api/people/accounts/x%3Asimonw", { enabled: true, owner: B });
  });
});

describe("стрічка", () => {
  it("відбір за людиною і закріплений пост", async () => {
    const fchollet = await board(B, "&account=x%3Afchollet");
    expect(fchollet.posts.map((p) => [p.id, p.pinned])).toEqual([
      ["x:2111507711653564543", false],
      ["x:2051370269445615965", true],
    ]);
    expect(fchollet.page.total).toBe(2);
  });

  it("пошук — і в тексті, і в процитованому", async () => {
    expect((await board(B, "&q=epicycles")).posts.map((p) => p.handle)).toEqual(["simonw"]);
    // «Argon» — лише в цитаті, яку навів simonw.
    expect((await board(B, "&q=argon")).posts.map((p) => p.handle)).toEqual(["simonw"]);
  });

  it("порядок: свіжі першими за замовчуванням, далі — за ключем і напрямом; чужий ключ — як за замовчуванням", async () => {
    const order = async (query: string) => (await board(B, `&days=0${query}`)).posts;
    const fresh = await order("");
    expect(fresh.map((p) => p.publishedAt)).toEqual([...fresh.map((p) => p.publishedAt)].sort((a, b) => b - a));

    const likes = (await order("&sort=likes")).map((p) => p.likes ?? -1);
    expect(likes).toEqual([...likes].sort((a, b) => b - a));
    const likesUp = (await order("&sort=likes&dir=asc")).map((p) => p.likes ?? -1);
    expect(likesUp).toEqual([...likes].reverse());

    const names = (await order("&sort=person")).map((p) => p.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "uk")));

    const lengths = (await order("&sort=length")).map((p) => Array.from(p.text).length);
    expect(lengths).toEqual([...lengths].sort((a, b) => b - a));

    expect((await order("&sort=bogus&dir=sideways")).map((p) => p.id)).toEqual(fresh.map((p) => p.id));
  });

  it("сторінки", async () => {
    const first = await board(B, "&limit=2");
    expect(first.posts).toHaveLength(2);
    expect(first.page).toEqual({ offset: 0, limit: 2, total: 8 });
    const last = await board(B, "&limit=2&offset=6");
    expect(last.posts).toHaveLength(2);
  });
});

describe("переклад", () => {
  /** Пост simonw із цитатою fofrAI. */
  const QUOTING = "x:2110151384289223103";
  const translate = (id: string, body: unknown = {}) =>
    api.send("POST", `/api/people/posts/${encodeURIComponent(id)}/translation`, body);

  it("складається моделлю з тексту й цитати — без жодного інструмента", async () => {
    claude.run.mockResolvedValue(answer("[ПОСТ]\nОК, «через епіцикли Фур'є» — це щось нове\n[ЦИТАТА]\nArgon напрочуд добре розуміє світ."));
    const res = await translate(QUOTING);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      text: "ОК, «через епіцикли Фур'є» — це щось нове",
      quote: "Argon напрочуд добре розуміє світ.",
      modelTitle: expect.any(String),
    });

    expect(claude.run).toHaveBeenCalledTimes(1);
    const opts = claude.run.mock.calls[0]![0] as { prompt: string; tools?: unknown };
    expect(opts.prompt).toContain('OK, "using Fourier epicycles" is a new twist');
    expect(opts.prompt).toContain("Процитований пост (");
  });

  it("готовий не кличе модель вдруге й приїжджає зі стрічкою; «заново» — кличе", async () => {
    await translate(QUOTING);
    expect(claude.run).not.toHaveBeenCalled();

    const [post] = (await board(B, "&q=epicycles")).posts;
    expect(post!.translation).toMatchObject({ text: "ОК, «через епіцикли Фур'є» — це щось нове" });
    // Неперекладені — без перекладу.
    expect((await board(B, "&q=python")).posts[0]!.translation).toBeNull();

    claude.run.mockResolvedValue(answer("[ПОСТ]\nГаразд, епіцикли — це новий поворот\n[ЦИТАТА]\nЦитата"));
    const again = await translate(QUOTING, { force: true });
    expect(claude.run).toHaveBeenCalledTimes(1);
    expect(again.body).toMatchObject({ text: "Гаразд, епіцикли — це новий поворот" });
  });

  it("порожня відповідь — 502, а поста немає — 404", async () => {
    claude.run.mockResolvedValue(answer("  "));
    expect((await translate("x:2109711203077619768")).status).toBe(502);
    expect((await board(B, "&q=python")).posts[0]!.translation).toBeNull();
    expect((await translate("x:404")).status).toBe(404);
  });
});

describe("коротко й оцінка під канал", () => {
  /** Пост simonw із цитатою fofrAI. */
  const QUOTING = "x:2110151384289223103";
  const summarize = (id: string, body: object = {}) =>
    api.send("POST", `/api/people/posts/${encodeURIComponent(id)}/summary`, { owner: B, ...body });
  const SCORED = [
    "FIT: 8 | нова модель зображень — близько до теми каналу",
    "VIRAL: 6 | помітно серед розробників",
    "ACCESS: now | демо відкрите",
    "Саймон Віллісон показує, як нова модель розуміє світ.",
    "- модель Argon від fofrAI",
    "- малює через епіцикли Фур'є",
  ].join("\n");

  beforeAll(() => {
    api.sqlite.prepare("UPDATE youtube_channels SET niche = ? WHERE id = ?").run("ШІ-моделі й інструменти для розробників", B);
  });
  afterAll(() => {
    api.sqlite.prepare("UPDATE youtube_channels SET niche = NULL WHERE id = ?").run(B);
  });
  beforeEach(() => {
    // Сторінка за посиланням у пості — не з мережі.
    vi.spyOn(api.get(ArticleReader), "read").mockResolvedValue({
      kind: "page",
      url: "https://example.com/argon",
      text: "Argon — нова модель зображень.",
    });
  });

  it("складається з поста й цитати одним викликом — зміст і три оцінки", async () => {
    claude.run.mockResolvedValue(answer(SCORED));
    const res = await summarize(QUOTING);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      summary: {
        gist: "Саймон Віллісон показує, як нова модель розуміє світ.",
        points: ["модель Argon від fofrAI", "малює через епіцикли Фур'є"],
        basis: "post",
      },
      fit: { score: 8, viral: { score: 6 }, access: { kind: "now" } },
      fitNote: null,
    });

    expect(claude.run).toHaveBeenCalledTimes(1);
    const { prompt } = claude.run.mock.calls[0]![0] as { prompt: string };
    expect(prompt).toContain("This is a post on X");
    expect(prompt).toContain("Post by ");
    expect(prompt).toContain("Quoted post by ");
    expect(prompt).toContain("so far on X:");
    expect(prompt).toContain("ШІ-моделі й інструменти для розробників");
  });

  it("готовий приїжджає зі стрічкою й моделі вдруге не кличе; «заново» — кличе", async () => {
    const page = await board(B, "&q=epicycles");
    expect(page.rateable).toBe(true);
    expect(page.posts[0]).toMatchObject({ summary: { basis: "post" }, fit: { score: 8 }, summaryError: null });

    await summarize(QUOTING);
    expect(claude.run).not.toHaveBeenCalled();

    claude.run.mockResolvedValue(answer(SCORED.replace("FIT: 8", "FIT: 5")));
    const again = await summarize(QUOTING, { force: true });
    expect(claude.run).toHaveBeenCalledTimes(1);
    expect(again.body).toMatchObject({ fit: { score: 5 } });
  });

  it("невдача лежить біля поста, доки наступна спроба не вдасться; поста немає — 404", async () => {
    const PYTHON = (await board(B, "&q=python")).posts[0]!.id;
    claude.run.mockResolvedValue(answer("  "));
    expect((await summarize(PYTHON)).status).toBe(502);
    expect((await board(B, "&q=python")).posts[0]).toMatchObject({ summary: null, summaryError: { message: expect.any(String) } });

    claude.run.mockResolvedValue(answer(SCORED));
    expect((await summarize(PYTHON)).status).toBe(200);
    expect((await board(B, "&q=python")).posts[0]!.summaryError).toBeNull();

    expect((await summarize("x:404")).status).toBe(404);
  });
});

describe("обхід", () => {
  it("читає ввімкнених; уже відомі пости — не нові", async () => {
    const res = await api.send("POST", "/api/people/sweep", { owner: B });
    expect(res.status).toBe(200);
    expect(res.body as PeopleSweepResult).toEqual({ accounts: 3, posts: 8, fresh: 0, problems: [] });
    expect(asked).toEqual(["karpathy", "simonw", "fchollet"]);

    const feed = await board(B);
    expect(feed.sweep.last).toMatchObject({ reason: "hand", accounts: 3, posts: 8, fresh: 0, error: null });
    expect(feed.sweep.nextAt).toBe(feed.sweep.last!.started_at + 30 * 60_000);
    expect(feed.sweep.every).toBe(30);
    // Обхід один — межі «нового» ще немає: на першому нове все.
    expect(feed.sweep.newSince).toBeNull();
  });

  it("таймер обходу — свій у каналу; 0 — лише кнопкою; чужі значення не приймаються", async () => {
    const res = await api.send("PATCH", "/api/people/sweep", { minutes: 10, owner: B });
    expect(res.status).toBe(200);
    const last = (await board(B)).sweep.last!;
    expect(res.body).toEqual({ every: 10, nextAt: last.started_at + 10 * 60_000 });
    expect((await board(B)).sweep).toMatchObject({ every: 10, nextAt: last.started_at + 10 * 60_000 });
    // Інший канал свого не міняв.
    expect((await board(A)).sweep.every).toBe(30);

    await api.send("PATCH", "/api/people/sweep", { minutes: 0, owner: B });
    expect((await board(B)).sweep).toMatchObject({ every: 0, nextAt: null });

    for (const minutes of [7, -5, "30", null]) {
      expect((await api.send("PATCH", "/api/people/sweep", { minutes, owner: B })).status).toBe(400);
    }
    expect((await board(B)).sweep.every).toBe(0);

    await api.send("PATCH", "/api/people/sweep", { minutes: 30, owner: B });
  });

  it("вимкнений лишається в списку, але в обхід не йде; межа «нового» — кінець попереднього обходу", async () => {
    const before = (await board(B)).sweep.last!;
    await api.send("PATCH", "/api/people/accounts/x%3Asimonw", { enabled: false, owner: B });
    await api.send("POST", "/api/people/sweep", { owner: B });
    expect(asked).toEqual(["karpathy", "fchollet"]);
    const feed = await board(B);
    expect(feed.accounts.find((a) => a.id === "x:simonw")?.enabled).toBe(false);
    expect(feed.sweep.newSince).toBe(before.finished_at);
  });

  it("«лише нові» — те, що з'явилось після попереднього обходу; число — на перемикачі", async () => {
    const { sweep } = await board(B);
    // Час заморожений: усе, що читали обходи, має ту саму мітку, що й межа. Новий пост — на мить пізніше.
    const at = sweep.newSince! + 1000;
    api.sqlite
      .prepare(
        `INSERT INTO people_posts (id, account_id, url, text, published_at, first_seen, seen_at, likes)
         VALUES ('x:fresh1', 'x:simonw', 'https://x.com/simonw/status/fresh1', 'щойно з обходу', ?, ?, ?, 5)`,
      )
      .run(FROZEN.getTime() - 3_600_000, at, at);

    const all = await board(B);
    expect(all.counts.new).toBe(1);
    expect(all.page.total).toBeGreaterThan(1);
    const only = await board(B, "&new=1");
    expect(only.posts.map((p) => p.id)).toEqual(["x:fresh1"]);
    expect(only.counts.new).toBe(1);
  });

  it("прибраний з одного каналу лишається в іншого разом із постами", async () => {
    await api.send("DELETE", `/api/people/accounts/x%3Akarpathy?owner=${B}`);
    expect((await board(B)).accounts.map((a) => a.id)).not.toContain("x:karpathy");
    const a = await board(A);
    expect(a.accounts.map((x) => x.id)).toEqual(["x:karpathy"]);
    expect(a.posts).toHaveLength(3);
  });

  it("прибраний звідусіль іде з каталогу разом із постами", async () => {
    await api.send("DELETE", `/api/people/accounts/x%3Akarpathy?owner=${A}`);
    const left = api.sqlite.prepare("SELECT count(*) AS n FROM people_posts WHERE account_id = 'x:karpathy'").get() as {
      n: number;
    };
    expect(left.n).toBe(0);
  });

  it("без жодної ввімкненої людини — відмова, а не порожній обхід", async () => {
    const res = await api.send("POST", "/api/people/sweep", { owner: A });
    expect(res).toEqual({ status: 400, body: expect.objectContaining({ error: "немає жодної ввімкненої людини" }) });
  });
});

describe("множник", () => {
  it("кожне число — проти типового поста тієї самої людини; молоді й закріплений типове не тягнуть", async () => {
    const fchollet = async () => board(B, "&account=x%3Afchollet&days=0");
    // Пости з фікстури — «з майбутнього» щодо замороженого часу: ще не дозріли, бази немає.
    const before = await fchollet();
    expect(before.accounts.find((a) => a.id === "x:fchollet")).toMatchObject({ median: null, sample: 0 });
    expect(before.posts[0]!.outlier).toEqual({ likes: null, views: null, replies: null });

    // Чотири дозрілі пости: медіана вподобань 250, переглядів 25 000, відповідей 25.
    const insert = api.sqlite.prepare(
      `INSERT INTO people_posts (id, account_id, url, text, published_at, first_seen, seen_at, likes, views, replies)
       VALUES (?, 'x:fchollet', ?, 'давній пост', ?, ?, ?, ?, ?, ?)`,
    );
    [100, 200, 300, 400].forEach((likes, i) => {
      const at = FROZEN.getTime() - (2 + i) * DAY;
      insert.run(`x:old${i}`, `https://x.com/fchollet/status/old${i}`, at, at, at, likes, likes * 100, likes / 10);
    });

    const after = await fchollet();
    const account = after.accounts.find((a) => a.id === "x:fchollet")!;
    expect(account).toMatchObject({ median: { likes: 250, views: 25_000, replies: 25 }, sample: 4 });

    const observations = after.posts.find((p) => p.id === "x:2111507711653564543")!;
    expect(observations.outlier.likes).toBeCloseTo(observations.likes! / 250);
    expect(observations.outlier.views).toBeCloseTo(observations.views! / 25_000);
    expect(observations.outlier.replies).toBeCloseTo(observations.replies! / 25);
    expect(after.posts.find((p) => p.id === "x:old3")!.outlier).toEqual({ likes: 1.6, views: 1.6, replies: 1.6 });
  });

  it("обхід лишає десять останніх постів людини, хоч які давні, — щоб було з чого рахувати типове", async () => {
    // Дванадцять постів, давніших за 90 днів: разом із шістьма свіжішими лишаться четверо найновіших із них.
    const insert = api.sqlite.prepare(
      `INSERT INTO people_posts (id, account_id, url, text, published_at, first_seen, seen_at, likes)
       VALUES (?, 'x:fchollet', 'https://x.com/fchollet', 'дуже давній', ?, ?, ?, 10)`,
    );
    for (let i = 0; i < 12; i++) {
      const at = FROZEN.getTime() - (100 + i) * DAY;
      insert.run(`x:ancient${i}`, at, at, at);
    }
    await api.send("POST", "/api/people/sweep", { owner: B });
    const left = api.sqlite
      .prepare("SELECT id FROM people_posts WHERE id LIKE 'x:ancient%' ORDER BY published_at DESC")
      .all() as { id: string }[];
    expect(left.map((r) => r.id)).toEqual(["x:ancient0", "x:ancient1", "x:ancient2", "x:ancient3"]);
  });
});
