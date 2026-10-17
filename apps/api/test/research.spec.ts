import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { NewsBoard, QuotaState, TrendBoard } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Розвідка в кожного каналу своя.
 *
 * Два канали в різних нішах — два різні списки конкурентів і джерел, дві
 * дошки, два набори прихованого. Спільне лише те, що однакове для всіх: картка
 * чужого каналу й сама новина — їх не обходять двічі.
 *
 * Google підмінений: перевіряти чужий сервер не наша робота, а от чиєю квотою
 * ми за нього платимо — наша.
 */

let api: Api;

const A = "UC-research-aaaaaaaaaaaaa";
const B = "UC-research-bbbbbbbbbbbbb";
/** Власний проєкт каналу B — номер із початку id клієнта. */
const B_PROJECT = "987654321098";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (ago: number) => FROZEN.getTime() - ago;

const trends = async (owner: string): Promise<TrendBoard> =>
  (await api.ask(`/api/trends?owner=${owner}&shorts=all`)).body as TrendBoard;
const news = async (owner: string): Promise<NewsBoard> =>
  (await api.ask(`/api/news?owner=${owner}`)).body as NewsBoard;

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const tokens = (id: string) =>
      JSON.stringify({
        refreshToken: `refresh-${id}`,
        accessToken: `access-${id}`,
        expiresAt: FROZEN.getTime() + DAY,
        scope: "https://www.googleapis.com/auth/youtube",
      });
    const channel = sqlite.prepare(
      `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at, video_app, client_id)
       VALUES (?, ?, ?, '', ?, ?, ?, ?)`,
    );
    channel.run(A, "Про залізо", tokens(A), at(10 * DAY), at(10 * DAY), null, null);
    channel.run(B, "Про кулінарію", tokens(B), at(5 * DAY), at(5 * DAY), "", `${B_PROJECT}-own.apps.googleusercontent.com`);
    sqlite.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('youtube_active_channel', ?)").run(A);

    // Чужі канали: за обома стежить A, за другим — ще й B.
    const rival = sqlite.prepare(
      `INSERT INTO trend_channels (id, title, uploads, added_at, checked_at, median, sample)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    rival.run("UC-rival-gpu", "GPU щодня", "UU-rival-gpu", at(9 * DAY), at(DAY), 10_000, 12);
    rival.run("UC-rival-mix", "Все підряд", "UU-rival-mix", at(9 * DAY), at(DAY), 20_000, 12);
    const follow = sqlite.prepare(
      "INSERT INTO trend_follows (owner, channel_id, enabled, added_at) VALUES (?, ?, 1, ?)",
    );
    follow.run(A, "UC-rival-gpu", at(9 * DAY));
    follow.run(A, "UC-rival-mix", at(9 * DAY));
    follow.run(B, "UC-rival-mix", at(4 * DAY));

    const video = sqlite.prepare(
      `INSERT INTO trend_videos (id, channel_id, title, published_at, duration_sec, views, first_seen, seen_at)
       VALUES (?, ?, ?, ?, 600, ?, ?, ?)`,
    );
    video.run("v-gpu", "UC-rival-gpu", "Нова відеокарта", at(DAY), 90_000, at(DAY), at(HOUR));
    video.run("v-mix", "UC-rival-mix", "Пиріг за десять хвилин", at(DAY), 70_000, at(DAY), at(HOUR));
    // Давно за будь-яким вікном — знаходиться лише пошуком за весь час.
    video.run("v-old", "UC-rival-gpu", "Стара ВІДЕОКАРТА за п’ять копійок", at(60 * DAY), 40_000, at(60 * DAY), at(HOUR));

    // Джерело новин — лише в A.
    sqlite
      .prepare("INSERT INTO news_sources (id, kind, title, url, added_at) VALUES (?, ?, ?, ?, ?)")
      .run("hn", "hn", "Hacker News", "", at(9 * DAY));
    sqlite
      .prepare("INSERT INTO news_follows (owner, source_id, enabled, added_at) VALUES (?, ?, 1, ?)")
      .run(A, "hn", at(9 * DAY));
    sqlite
      .prepare(
        `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at, score)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run("hn:1", "hn", "Нова відеокарта вдвічі швидша", "https://example.com/1", at(2 * HOUR), at(2 * HOUR), at(HOUR), 500);
    sqlite
      .prepare(
        `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at, score)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run("hn:old", "hn", "Відеокарти минулого року", "https://example.com/old", at(20 * DAY), at(20 * DAY), at(HOUR), 300);
  });
}, 60_000);

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await api?.close();
});

describe("тренди", () => {
  it("у кожного каналу своя дошка — зі своїми конкурентами", async () => {
    const a = await trends(A);
    const b = await trends(B);

    expect(a.channels.map((c) => c.id).sort()).toEqual(["UC-rival-gpu", "UC-rival-mix"]);
    expect(b.channels.map((c) => c.id)).toEqual(["UC-rival-mix"]);

    expect(a.videos.map((v) => v.id).sort()).toEqual(["v-gpu", "v-mix"]);
    expect(b.videos.map((v) => v.id)).toEqual(["v-mix"]);
  });

  it("без каналу в запиті — дошка обраного", async () => {
    const board = (await api.ask("/api/trends?shorts=all")).body as TrendBoard;
    expect(board.channels).toHaveLength(2);
  });

  it("порядок і напрям — з параметрів; незнайомий порядок не валить дошку", async () => {
    const order = async (query: string) => {
      const res = await api.ask(`/api/trends?owner=${A}&shorts=all&${query}`);
      expect(res.status).toBe(200);
      return (res.body as TrendBoard).videos.map((v) => v.id);
    };

    // 90 тис. при медіані 10 тис. — 9×; 70 тис. при 20 тис. — 3,5×.
    expect(await order("sort=outlier")).toEqual(["v-gpu", "v-mix"]);
    expect(await order("sort=views&dir=asc")).toEqual(["v-mix", "v-gpu"]);
    expect(await order("sort=bogus&dir=sideways")).toEqual(["v-gpu", "v-mix"]);
  });

  it("незнайомий порядок не валить і стрічку новин", async () => {
    const res = await api.ask(`/api/news?owner=${A}&status=all&sort=bogus&dir=sideways`);
    expect(res.status).toBe(200);
    expect((res.body as NewsBoard).stories.map((s) => s.id)).toEqual(["hn:1"]);
  });

  it("стрічка гортається: зсув за кінцем — остання сторінка, а не порожнеча", async () => {
    const board = (await api.ask(`/api/news?owner=${A}&status=all&limit=1&offset=5`)).body as NewsBoard;
    expect(board.page).toEqual({ offset: 0, limit: 1, total: 1 });
    expect(board.stories.map((s) => s.id)).toEqual(["hn:1"]);
  });

  it("пошук — підрядком у назві, без регістру, у межах вікна", async () => {
    const found = async (query: string) => {
      const board = (await api.ask(`/api/trends?owner=${A}&shorts=all&q=${encodeURIComponent(query)}`)).body as TrendBoard;
      return board.videos.map((v) => v.id).sort();
    };

    expect(await found("відеокарт")).toEqual(["v-gpu"]);
    expect(await found("ПИРІГ")).toEqual(["v-mix"]);
    // Назва каналу — не назва відео: для неї є свій фільтр.
    expect(await found("gpu щодня")).toEqual([]);
    expect(await found("  ")).toEqual(["v-gpu", "v-mix"]);
    expect(await found("суші")).toEqual([]);
  });

  it("нуль днів — без вікна: пошук бачить усе, що лежить у базі", async () => {
    const board = (await api.ask(`/api/trends?owner=${A}&shorts=all&days=0&q=${encodeURIComponent("відеокарт")}`))
      .body as TrendBoard;
    expect(board.window.days).toBe(0);
    expect(board.videos.map((v) => v.id).sort()).toEqual(["v-gpu", "v-old"]);
    expect(board.page.total).toBe(2);

    // Апостроф у назві й у запиті — різні знаки, а слово те саме.
    const apostrophe = (await api.ask(`/api/trends?owner=${A}&days=0&q=${encodeURIComponent("п'ять")}`))
      .body as TrendBoard;
    expect(apostrophe.videos.map((v) => v.id)).toEqual(["v-old"]);
  });

  it("стрічка новин шукає в назвах, а за весь час — і старе", async () => {
    const found = async (query: string) =>
      ((await api.ask(`/api/news?owner=${A}&${query}`)).body as NewsBoard).stories.map((s) => s.id).sort();

    expect(await found(`q=${encodeURIComponent("Відеокарт")}`)).toEqual(["hn:1"]);
    expect(await found(`q=${encodeURIComponent("відеокарт")}&days=0`)).toEqual(["hn:1", "hn:old"]);
    expect(await found("q=hacker")).toEqual([]);
    expect(await found("q=nothing")).toEqual([]);
  });

  it("прибране з дошки одного каналу лишається на дошці іншого", async () => {
    const res = await api.send("PATCH", "/api/trends/videos/v-mix", { hidden: true, owner: B });
    expect(res.status).toBe(200);

    expect((await trends(B)).videos).toHaveLength(0);
    expect((await trends(A)).videos.map((v) => v.id)).toContain("v-mix");
  });

  it("вимкнений у B канал у A лишається ввімкненим", async () => {
    await api.send("PATCH", "/api/trends/channels/UC-rival-mix", { enabled: false, owner: B });
    expect((await trends(B)).channels[0]?.enabled).toBe(false);
    expect((await trends(A)).channels.find((c) => c.id === "UC-rival-mix")?.enabled).toBe(true);
    await api.send("PATCH", "/api/trends/channels/UC-rival-mix", { enabled: true, owner: B });
  });

  it("список можна взяти в сусіда — без його прихованого", async () => {
    const res = await api.send("POST", "/api/trends/copy", { from: A, owner: B });
    expect((res.body as { added: number }).added).toBe(1);

    const b = await trends(B);
    expect(b.channels.map((c) => c.id).sort()).toEqual(["UC-rival-gpu", "UC-rival-mix"]);
    // Приховане B лишилось прихованим, а чуже приховане не приїхало.
    expect(b.videos.map((v) => v.id)).toEqual(["v-gpu"]);
  });

  it("прибраний з одного списку канал лишається в каталозі, поки за ним стежить інший", async () => {
    await api.send("DELETE", `/api/trends/channels/UC-rival-gpu?owner=${B}`);
    expect((await trends(B)).channels.map((c) => c.id)).toEqual(["UC-rival-mix"]);
    expect((await trends(A)).channels).toHaveLength(2);

    await api.send("DELETE", `/api/trends/channels/UC-rival-gpu?owner=${A}`);
    const row = api.sqlite.prepare("SELECT id FROM trend_channels WHERE id = 'UC-rival-gpu'").get();
    expect(row).toBeUndefined();
    // Разом із каналом пішли і його відео.
    const video = api.sqlite.prepare("SELECT id FROM trend_videos WHERE id = 'v-gpu'").get();
    expect(video).toBeUndefined();
  });
});

describe("обхід платить квотою свого каналу", () => {
  /** Google віддає одне відео на плейлист і статистику до нього. */
  function googleAnswers() {
    const real = globalThis.fetch;
    const seen: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (!url.includes("googleapis.com")) return real(input as never, init);

      const auth = new Headers(init?.headers).get("authorization") ?? "";
      seen.push(`${auth} ${url}`);
      const json = (body: unknown) =>
        Promise.resolve(new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } }));

      if (url.includes("/playlistItems")) return json({ items: [{ contentDetails: { videoId: "v-mix" } }] });
      if (url.includes("/videos")) {
        return json({
          items: [
            {
              id: "v-mix",
              snippet: { channelId: "UC-rival-mix", title: "Пиріг за десять хвилин", publishedAt: new Date(at(DAY)).toISOString() },
              contentDetails: { duration: "PT10M" },
              statistics: { viewCount: "75000" },
            },
          ],
        });
      }
      throw new Error(`тест не чекав запиту до ${url}`);
    });
    return seen;
  }

  const quota = async (channel: string) =>
    (await api.ask(`/api/youtube/quota?channel=${channel}`)).body as QuotaState;

  it("обхід списку B іде ключем B і списується з його власного проєкту", async () => {
    const seen = googleAnswers();
    const sharedBefore = (await quota(A)).spent;

    const res = await api.send("POST", "/api/trends/sweep", { owner: B });
    expect(res.status).toBe(200);

    // Лише ключем B: жоден запит не пішов від імені A.
    expect(seen.length).toBeGreaterThan(0);
    for (const line of seen) expect(line).toContain(`access-${B}`);

    const own = await quota(B);
    expect(own.project).toBe(B_PROJECT);
    expect(own.spent).toBe(2);
    // Спільна квота не зрушила.
    expect((await quota(A)).spent).toBe(sharedBefore);
  });

  it("журнал обходів у кожного свій", async () => {
    expect((await trends(B)).sweep.last?.channels).toBe(1);
    expect((await trends(A)).sweep.last).toBe(null);
  });
});

describe("новини", () => {
  it("стрічка каналу — лише з його джерел", async () => {
    expect((await news(A)).stories.map((s) => s.id)).toEqual(["hn:1"]);
    expect((await news(B)).stories).toHaveLength(0);
    expect((await news(B)).sources).toHaveLength(0);
  });

  it("джерела за замовчуванням — кнопкою, і GitHub вимкненим", async () => {
    const res = await api.send("POST", "/api/news/defaults", { owner: B });
    expect((res.body as { added: number }).added).toBe(4);

    const sources = (await news(B)).sources;
    expect(sources.map((s) => s.id).sort()).toEqual(["github", "hn", "lobsters", "techmeme"]);
    expect(sources.find((s) => s.id === "github")?.enabled).toBe(false);
    // HN уже був у каталозі — його матеріали B бачить одразу, без обходу.
    expect((await news(B)).stories.map((s) => s.id)).toEqual(["hn:1"]);
  });

  it("прибрана в одного новина лишається в іншого", async () => {
    await api.send("PATCH", "/api/news/stories/hn%3A1", { hidden: true, owner: A });
    expect((await news(A)).stories).toHaveLength(0);
    expect((await news(B)).stories).toHaveLength(1);
  });

  it("джерело, яке не читає ніхто, іде з каталогу", async () => {
    await api.send("DELETE", `/api/news/sources/lobsters?owner=${B}`);
    const row = api.sqlite.prepare("SELECT id FROM news_sources WHERE id = 'lobsters'").get();
    expect(row).toBeUndefined();
    // А те, що читає A, лишається, хоч B його й прибрав.
    await api.send("DELETE", `/api/news/sources/hn?owner=${B}`);
    expect(api.sqlite.prepare("SELECT id FROM news_sources WHERE id = 'hn'").get()).toBeDefined();
  });
});

describe("розвідка до першого каналу", () => {
  it("список без власника забирає перший підключений канал", async () => {
    api.sqlite
      .prepare("INSERT INTO trend_channels (id, title, uploads, added_at) VALUES (?, ?, ?, ?)")
      .run("UC-orphan", "Без власника", "UU-orphan", at(DAY));
    api.sqlite
      .prepare("INSERT INTO trend_follows (owner, channel_id, enabled, added_at) VALUES ('', ?, 1, ?)")
      .run("UC-orphan", at(DAY));

    const { ResearchOrphans } = await import("../src/contexts/research/public-api");
    api.get(ResearchOrphans).adopt(A);

    expect((await trends(A)).channels.map((c) => c.id)).toContain("UC-orphan");
    const left = api.sqlite.prepare("SELECT count(*) AS n FROM trend_follows WHERE owner = ''").get() as { n: number };
    expect(left.n).toBe(0);
  });
});
