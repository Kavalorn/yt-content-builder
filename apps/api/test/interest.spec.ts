import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { InterestBoard, InterestTopic, TrendBoard } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Інтерес до тем — від кнопки до позначки на дошці відео.
 *
 * Джерела підмінені: Вікіпедія віддає втричі більше переглядів за останній
 * тиждень, Hacker News — нічого. Перевіряється те, що
 * тримає весь розділ: тема з'являється одразу з історією, у кожного каналу
 * свої теми, а ряд один на всіх — і не читається двічі.
 */

let api: Api;

const A = "UC-interest-aaaaaaaaaaaaa";
const B = "UC-interest-bbbbbbbbbbbbb";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (ago: number) => FROZEN.getTime() - ago;
/** Остання повна доба на замороженому годиннику. */
const LAST = Math.floor(FROZEN.getTime() / DAY) - 1;

/** npm серед джерел більше немає — запит до нього тест відбиває як несподіваний. */
const EXTERNAL = ["wikipedia.org", "wikimedia.org", "hn.algolia.com", "npmjs.org"];

/** Хто про що питав зовнішні джерела. */
let asked: URL[] = [];

const stamp = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

function sources() {
  const real = globalThis.fetch;
  asked = [];
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw);
    if (!EXTERNAL.some((host) => url.hostname.endsWith(host))) return real(input as never, init);
    asked.push(url);

    const json = (body: unknown, status = 200) =>
      Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

    if (url.hostname === "en.wikipedia.org") {
      const title = url.searchParams.get("titles");
      if (title === "React") return json({ query: { pages: [{ title: "React", pageprops: { disambiguation: "" } }] } });
      if (title) return json({ query: { pages: [{ title: "Bun (software)" }] } });
      return json({
        query: { pages: [{ title: "Bun (software)", index: 1, description: "JavaScript runtime" }] },
      });
    }
    if (url.hostname === "wikimedia.org") {
      // …/daily/YYYYMMDD00/YYYYMMDD00
      const [from, to] = url.pathname.split("/").slice(-2).map((s) => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)) / DAY);
      const items = [];
      for (let day = from!; day <= to!; day += 1) {
        const ts = `${stamp(day).replaceAll("-", "")}00`;
        items.push({ timestamp: ts, views: day > LAST - 7 ? 300 : 100 });
      }
      return json({ items });
    }
    if (url.hostname === "hn.algolia.com") return json({ nbHits: 0, hits: [] });
    throw new Error(`тест не чекав запиту до ${url}`);
  });
}

const board = async (owner: string, weeks?: number): Promise<InterestBoard> =>
  (await api.ask(`/api/interest?owner=${owner}${weeks ? `&weeks=${weeks}` : ""}`)).body as InterestBoard;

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
      `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at)
       VALUES (?, ?, ?, '', ?, ?)`,
    );
    channel.run(A, "Про код", tokens(A), at(10 * DAY), at(10 * DAY));
    channel.run(B, "Теж про код", tokens(B), at(5 * DAY), at(5 * DAY));
    sqlite.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('youtube_active_channel', ?)").run(A);

    sqlite
      .prepare(
        `INSERT INTO trend_channels (id, title, uploads, added_at, checked_at, median, sample)
         VALUES ('UC-rival', 'Код щодня', 'UU-rival', ?, ?, 10000, 12)`,
      )
      .run(at(9 * DAY), at(DAY));
    sqlite
      .prepare("INSERT INTO trend_follows (owner, channel_id, enabled, added_at) VALUES (?, 'UC-rival', 1, ?)")
      .run(A, at(9 * DAY));
    const video = sqlite.prepare(
      `INSERT INTO trend_videos (id, channel_id, title, published_at, duration_sec, views, first_seen, seen_at)
       VALUES (?, 'UC-rival', ?, ?, 600, ?, ?, ?)`,
    );
    video.run("v-bun", "Why Bun is so fast", at(2 * DAY), 30_000, at(2 * DAY), at(HOUR));
    video.run("v-bunny", "Bunny cake in Rust", at(3 * DAY), 12_000, at(3 * DAY), at(HOUR));
  });
}, 60_000);

afterAll(async () => {
  await api?.close();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("нова тема", () => {
  it("з'являється одразу з історією за два роки", async () => {
    sources();
    const res = await api.send("POST", "/api/interest/topics", { owner: A, title: "Bun", wiki: "Bun" });
    expect(res.status).toBe(200);

    const topic = res.body as InterestTopic;
    expect(topic.title).toBe("Bun");
    expect(topic.series.map((s) => [s.source, s.key])).toEqual([
      ["wiki", "Bun (software)"],
      ["hn", "bun"],
    ]);

    // Історія — на всю глибину.
    const views = asked.find((u) => u.hostname === "wikimedia.org")!;
    expect(views.pathname).toContain(`/daily/${stamp(LAST - 729).replaceAll("-", "")}00/`);
    expect(asked.some((u) => u.hostname.endsWith("npmjs.org"))).toBe(false);
  });

  it("росте там, де виросло, і лише там", async () => {
    const [topic] = (await board(A)).topics;
    const wiki = topic!.series.find((s) => s.source === "wiki")!;
    const hn = topic!.series.find((s) => s.source === "hn")!;

    expect(wiki.weekly).toHaveLength(52);
    expect(wiki.lastWeek).toBe(2_100);
    expect(wiki.change).toBeCloseTo(2);
    expect(wiki.rising).toBe(true);
    // Нулі — це прочитані нулі, а не «не знаємо».
    expect(hn.weekly.every((v) => v === 0)).toBe(true);
    expect(hn.change).toBe(null);

    expect(topic!.lead).toEqual({ source: "wiki", change: wiki.change, rising: true, falling: false });
  });

  it("бачить тему в ніші цілим словом: «Bunny» — не про Bun", async () => {
    const [topic] = (await board(A)).topics;
    expect(topic!.niche.videos).toBe(1);
    expect(topic!.niche.top?.id).toBe("v-bun");
    expect(topic!.niche.median).toBeCloseTo(3);
  });

  it("позначка на дошці відео — лише там, де тема в назві", async () => {
    const trends = (await api.ask(`/api/trends?owner=${A}&shorts=all`)).body as TrendBoard;
    const bun = trends.videos.find((v) => v.id === "v-bun")!;
    const bunny = trends.videos.find((v) => v.id === "v-bunny")!;
    expect(bun.topics).toEqual([expect.objectContaining({ title: "Bun", rising: true, source: "wiki" })]);
    expect(bunny.topics).toEqual([]);
  });

  it("графік — на стільки тижнів, скільки просили; незнайоме — рік", async () => {
    expect((await board(A, 13)).topics[0]!.series[0]!.weekly).toHaveLength(13);
    expect((await board(A, 7)).weeks).toBe(52);
  });
});

describe("відмови", () => {
  it("та сама тема двічі — ні", async () => {
    sources();
    const res = await api.send("POST", "/api/interest/topics", { owner: A, title: "bun" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "тема «bun» уже є" });
  });

  it("сторінка неоднозначності — ні, і тема не заводиться", async () => {
    sources();
    const res = await api.send("POST", "/api/interest/topics", { owner: A, title: "React", wiki: "React" });
    expect(res.status).toBe(400);
    expect((res.body as { error: string }).error).toContain("неоднозначності");
    expect((await board(A)).topics.map((t) => t.title)).toEqual(["Bun"]);
  });
});

describe("у кожного каналу свої теми, а ряд один на всіх", () => {
  it("теми A не видно в B", async () => {
    expect((await board(B)).topics).toEqual([]);
  });

  it("та сама тема в B не читає джерела вдруге", async () => {
    sources();
    const res = await api.send("POST", "/api/interest/topics", { owner: B, title: "Bun", wiki: "Bun" });
    expect(res.status).toBe(200);
    // Звірка назви статті — так; перегляди й Hacker News — з бази.
    expect(asked.map((u) => u.hostname)).toEqual(["en.wikipedia.org"]);
    expect((res.body as InterestTopic).series.find((s) => s.source === "wiki")!.lastWeek).toBe(2_100);
  });

  it("прибрана в A тема лишає ряд, поки ним користується B", async () => {
    const id = (await board(A)).topics[0]!.id;
    expect((await api.send("DELETE", `/api/interest/topics/${id}?owner=${A}`)).status).toBe(200);
    expect((await board(A)).topics).toEqual([]);

    const count = (source: string) =>
      (api.sqlite.prepare("SELECT count(*) AS n FROM interest_points WHERE source = ?").get(source) as { n: number }).n;
    expect(count("wiki")).toBeGreaterThan(0);
  });

  it("кнопка перечитує лише хвіст, а не два роки", async () => {
    sources();
    const res = await api.send("POST", "/api/interest/refresh", { owner: B });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ read: 2, failed: [] });

    const views = asked.find((u) => u.hostname === "wikimedia.org")!;
    expect(views.pathname).toContain(`/daily/${stamp(LAST - 9).replaceAll("-", "")}00/`);
  });

  it("підбір ключа: статті за словами", async () => {
    sources();
    const res = await api.ask("/api/interest/lookup?q=bun");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      query: "bun",
      wiki: [{ title: "Bun (software)", description: "JavaScript runtime", url: "https://en.wikipedia.org/wiki/Bun_(software)" }],
      problems: [],
    });
  });
});
