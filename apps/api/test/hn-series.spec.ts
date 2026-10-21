import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { NewsBoard, StoryTrailDetail } from "@ycb/contracts";
import { HnCollectorService } from "../src/contexts/research/application/news/hn/hn-collector.service";
import { NewsRepository } from "../src/contexts/research/infrastructure/news/news.repository";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Часові ряди Hacker News: збирач і графік у стрічці.
 *
 * Hacker News підмінений: Algolia віддає історії з вікна, яке просив збирач, а
 * офіційний API — рейтинг і карму. Час обходів збирачеві передається явно,
 * тож тут видно, що він пише при першому обході, при повторному без змін, при
 * зміні балів і коли рейтинг не прочитався.
 */

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const NOW = FROZEN.getTime();
const sec = (ms: number) => Math.floor(ms / 1000);

type Story = { id: number; title: string; points: number; comments: number; created: number; tags?: string[] };

/** Що «зараз» на Hacker News. */
const hn: { stories: Story[]; top: number[] | "fail" } = {
  stories: [
    { id: 101, title: "Злітає", points: 40, comments: 5, created: NOW - 30 * MIN },
    { id: 102, title: "Мертва", points: 2, comments: 0, created: NOW - 90 * MIN, tags: ["ask_hn"] },
    { id: 103, title: "Старша жива", points: 12, comments: 3, created: NOW - 10 * HOUR },
    { id: 104, title: "Старша мертва", points: 1, comments: 0, created: NOW - 10 * HOUR },
  ],
  top: [101, ...Array.from({ length: 38 }, (_, i) => 900 + i), 103],
};

let api: Api;
let collector: HnCollectorService;

const story = (id: number) => hn.stories.find((s) => s.id === id)!;
const item = (id: number) =>
  api.sqlite.prepare("SELECT * FROM hn_items WHERE id = ?").get(id) as Record<string, number | string | null> | undefined;
const samples = (id: number) =>
  api.sqlite.prepare("SELECT at, score, comments, rank FROM hn_samples WHERE item_id = ? ORDER BY at").all(id) as {
    at: number;
    score: number;
    rank: number | null;
  }[];
const ticks = () =>
  api.sqlite.prepare("SELECT kind, created_from, created_to, min_score, items, ranked, error FROM hn_ticks ORDER BY id").all() as {
    kind: string;
    created_from: number;
    created_to: number;
    min_score: number;
    items: number;
    ranked: number;
    error: string | null;
  }[];

function stubHackerNews() {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw);
    if (url.hostname !== "hn.algolia.com" && url.hostname !== "hacker-news.firebaseio.com") {
      return real(input as never, init);
    }
    const json = (body: unknown, status = 200) =>
      Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

    if (url.hostname === "hn.algolia.com") {
      const filters = (url.searchParams.get("numericFilters") ?? "").split(",");
      const value = (prefix: string) => {
        const found = filters.find((f) => f.startsWith(prefix));
        return found === undefined ? null : Number(found.slice(prefix.length));
      };
      const from = value("created_at_i>=") ?? 0;
      const to = value("created_at_i<") ?? Infinity;
      const minPoints = value("points>=") ?? 0;
      const hits = hn.stories
        .filter((s) => sec(s.created) >= from && sec(s.created) < to && s.points >= minPoints)
        .map((s) => ({
          objectID: String(s.id),
          title: s.title,
          url: `https://example.com/${s.id}`,
          author: `author${s.id}`,
          points: s.points,
          num_comments: s.comments,
          created_at_i: sec(s.created),
          _tags: ["story", `story_${s.id}`, ...(s.tags ?? [])],
        }));
      return json({ nbHits: hits.length, hits });
    }
    if (url.pathname.endsWith("/topstories.json")) {
      return hn.top === "fail" ? json({ error: "down" }, 503) : json(hn.top);
    }
    const user = url.pathname.match(/\/user\/(.+)\.json$/);
    if (user) return json({ id: user[1], karma: 1234, created: sec(NOW - 400 * DAY) });
    throw new Error(`тест не чекав запиту до ${url}`);
  });
}

beforeAll(async () => {
  api = await startApi((sqlite) => {
    sqlite
      .prepare("INSERT INTO news_sources (id, kind, title, url, added_at) VALUES ('hn', 'hn', 'Hacker News', '', ?)")
      .run(NOW - 9 * DAY);
    sqlite
      .prepare("INSERT INTO news_sources (id, kind, title, url, added_at) VALUES ('rss:blog', 'rss', 'Блог', 'https://blog.example', ?)")
      .run(NOW - 9 * DAY);
    const follow = sqlite.prepare("INSERT INTO news_follows (owner, source_id, enabled, added_at) VALUES ('', ?, 1, ?)");
    follow.run("hn", NOW - 9 * DAY);
    follow.run("rss:blog", NOW - 9 * DAY);
    const news = sqlite.prepare(
      `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at, score, comments)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    news.run("hn:101", "hn", "Злітає", "https://example.com/101", NOW - 30 * MIN, NOW, NOW, 40, 5);
    news.run("rss:blog:1", "rss:blog", "Запис у блозі", "https://blog.example/1", NOW - HOUR, NOW, NOW, null, null);
  });
  collector = api.get(HnCollectorService);
  stubHackerNews();
});

afterAll(async () => {
  vi.restoreAllMocks();
  vi.setSystemTime(FROZEN);
  await api?.close();
});

describe("збирач Hacker News", () => {
  it("перший обхід бере всі молоді історії й живі старші, з місцем на головній", async () => {
    await collector.tick(NOW);

    expect(item(101)).toMatchObject({ score: 40, comments: 5, rank: 1, best_rank: 1, front_at: NOW, kind: "story" });
    expect(item(102)).toMatchObject({ score: 2, rank: null, best_rank: null, front_at: null, kind: "ask" });
    // Сорокове місце — не головна, але найвище місце запам'ятовується.
    expect(item(103)).toMatchObject({ score: 12, rank: null, best_rank: 40, front_at: null });
    // Старша за шість годин і мертва — у збирач не потрапляє.
    expect(item(104)).toBeUndefined();

    expect(samples(101)).toEqual([{ at: NOW, score: 40, comments: 5, rank: 1 }]);
    expect(ticks()).toEqual([
      { kind: "young", created_from: NOW - 6 * HOUR, created_to: NOW + MIN, min_score: 0, items: 2, ranked: 1, error: null },
      { kind: "older", created_from: NOW - 50 * HOUR, created_to: NOW - 6 * HOUR, min_score: 3, items: 1, ranked: 1, error: null },
    ]);
    // Автори — один раз, з кармою й віком акаунта.
    expect(item(101)).toMatchObject({ author_karma: 1234, author_since: sec(NOW - 400 * DAY) * 1000, author_checked: NOW });
  });

  it("повторний обхід без змін нового заміру не пише, а зміна — пише", async () => {
    await collector.tick(NOW + 2 * MIN);
    expect(samples(101)).toHaveLength(1);
    // Старші — раз на п'ятнадцять хвилин, тож цього разу лише молоді.
    expect(ticks().map((t) => t.kind)).toEqual(["young", "older", "young"]);

    story(101).points = 55;
    await collector.tick(NOW + 4 * MIN);
    expect(samples(101).map((s) => s.score)).toEqual([40, 55]);
    expect(item(101)).toMatchObject({ score: 55, seen_at: NOW + 4 * MIN });
  });

  it("рейтинг не прочитався — місце лишається тим, що було", async () => {
    hn.top = "fail";
    await collector.tick(NOW + 6 * MIN);
    expect(item(101)).toMatchObject({ rank: 1, score: 55 });
    expect(samples(101)).toHaveLength(2);
    expect(ticks().at(-1)).toMatchObject({ kind: "young", ranked: 0, error: null });
  });

  it("стрічка показує графік історії Hacker News, а в інших джерел його немає", async () => {
    vi.setSystemTime(NOW + 6 * MIN);
    try {
      const board = (await api.ask("/api/news")).body as NewsBoard;
      const hnStory = board.stories.find((s) => s.id === "hn:101")!;
      const rss = board.stories.find((s) => s.id === "rss:blog:1")!;

      expect(hnStory.trail).not.toBeNull();
      expect(hnStory.trail!.points).toHaveLength(24);
      // До першого обходу (30-та хвилина життя) збирач історії не бачив — там дірка, далі 40, потім 55.
      expect(hnStory.trail!.points.slice(0, 21).every((p) => p === null)).toBe(true);
      expect(hnStory.trail!.points.slice(-3)).toEqual([40, 40, 55]);
      // Увесь час, що збирач її бачив, — перше місце на головній.
      expect(hnStory.trail!.ranks.slice(0, 21).every((r) => r === null)).toBe(true);
      expect(hnStory.trail!.ranks.slice(-3)).toEqual([1, 1, 1]);
      expect(hnStory.trail!.bestRank).toBe(1);
      // На головній бувала лише одна історія — для «типової» замало.
      expect(board.typicalTrail).toBeNull();

      // Великий графік — та сама історія вчетверо густіше, з тими самими кінцями.
      const detail = (await api.ask(`/api/news/stories/${encodeURIComponent("hn:101")}/trail`)).body as StoryTrailDetail;
      expect(detail.trail!.points).toHaveLength(96);
      expect(detail.trail!.points.at(-1)).toBe(55);
      expect(detail.trail!.ranks.at(-1)).toBe(1);
      expect(detail.trail!.spanHours).toBeCloseTo(0.6);
      expect(detail.typical).toBeNull();
      const none = (await api.ask(`/api/news/stories/${encodeURIComponent("rss:blog:1")}/trail`)).body as StoryTrailDetail;
      expect(none.trail).toBeNull();
      expect(hnStory.trail!.spanHours).toBeCloseTo(0.6);
      expect(rss.trail).toBeNull();
      // Бали в стрічці — від збирача, а не з годинного обходу (там було 40).
      expect(hnStory).toMatchObject({ score: 55, comments: 5 });
      // Пів години тому збирач історії ще не бачив, а попереднього заміру стрічки немає — темпу теж.
      expect(hnStory.growth).toBeNull();
    } finally {
      vi.setSystemTime(FROZEN);
    }
  });

  it("темп у стрічці — приріст за останні пів години з ряду збирача", async () => {
    story(101).points = 115;
    story(101).comments = 9;
    await collector.tick(NOW + 36 * MIN);

    vi.setSystemTime(NOW + 36 * MIN);
    try {
      const board = (await api.ask("/api/news")).body as NewsBoard;
      const hnStory = board.stories.find((s) => s.id === "hn:101")!;
      expect(hnStory).toMatchObject({ score: 115, comments: 9 });
      // Пів години тому (6-та хвилина) було 55: +60 балів за пів години.
      expect(hnStory.growth).toBeCloseTo(120);
    } finally {
      vi.setSystemTime(FROZEN);
    }
    // Історій, яких немає в стрічці, збирач туди не додає.
    const row = api.sqlite.prepare("SELECT count(*) AS n FROM news_stories WHERE id LIKE 'hn:%'").get() as { n: number };
    expect(row.n).toBe(1);
  });

  it("на 48-й годині записує підсумок, а дозріле через тиждень проріджує", async () => {
    hn.top = [101];
    await collector.tick(NOW + 49 * HOUR);
    expect(item(101)).toMatchObject({ final_score: 115, final_comments: 9, final_at: NOW + 49 * HOUR });
    expect(item(102)).toMatchObject({ final_score: 2 });

    await collector.tick(NOW + 8 * DAY);
    expect(item(101)).toMatchObject({ thinned: 1 });
    // Трьох замірів сітка не чіпає: усі — на її межах.
    expect(samples(101).map((s) => s.score)).toEqual([40, 55, 115]);
  });

  it("збій оновлення стрічки не робить обхід невдалим: заміри вже записані", async () => {
    const news = api.get(NewsRepository);
    const spy = vi.spyOn(news, "refreshScores").mockImplementation(() => {
      throw new Error("база зайнята");
    });
    try {
      hn.stories.push({ id: 105, title: "Нова", points: 3, comments: 0, created: NOW + 9 * DAY - 10 * MIN });
      await collector.tick(NOW + 9 * DAY);
      expect(item(105)).toMatchObject({ score: 3 });
      expect(ticks().filter((t) => t.kind === "young").at(-1)).toMatchObject({ items: 1, error: null });
    } finally {
      spy.mockRestore();
    }
  });
});
