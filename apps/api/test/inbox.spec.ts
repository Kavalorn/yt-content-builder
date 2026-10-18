import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { InboxBoard, NewsSource, PeopleBoard } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Підписки: дзвіночок на людині чи джерелі — і її нове лежить там, доки його
 * не позначать прочитаним.
 *
 * Обходів тут немає: те, що «приніс обхід», кладеться в базу рядком із
 * пізнішим «уперше побачено». Перевіряється не читання X чи RSS, а те, що з
 * принесеного вважається новим.
 */

let api: Api;

const A = "UC-inbox-aaaaaaaaaaaaaaaa";
const B = "UC-inbox-bbbbbbbbbbbbbbbb";
const NOW = FROZEN.getTime();
const DAY = 86_400_000;
const LATER = NOW + 60_000;
const LATER_STILL = NOW + 120_000;

const inbox = async (owner: string, query = ""): Promise<InboxBoard> =>
  (await api.ask(`/api/inbox?owner=${owner}${query}`)).body as InboxBoard;

const post = (id: string, account: string, publishedAt: number, firstSeen: number) =>
  api.sqlite
    .prepare(
      `INSERT INTO people_posts (id, account_id, url, text, published_at, first_seen, seen_at, likes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 100)`,
    )
    .run(id, account, `https://x.com/${account}/status/${id}`, `пост ${id}`, publishedAt, firstSeen, firstSeen);

const story = (id: string, source: string, publishedAt: number, firstSeen: number) =>
  api.sqlite
    .prepare(
      `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at, score)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
    )
    .run(id, source, `Матеріал ${id}`, `https://example.com/${id}`, publishedAt, firstSeen, firstSeen);

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const channel = sqlite.prepare(
      `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at, video_app, client_id)
       VALUES (?, ?, '{}', '', ?, ?, NULL, NULL)`,
    );
    channel.run(A, "Про ШІ", NOW - 10 * DAY, NOW - 10 * DAY);
    channel.run(B, "Про код", NOW - 5 * DAY, NOW - 5 * DAY);

    const account = sqlite.prepare(
      `INSERT INTO people_accounts (id, platform, handle, name, added_at, checked_at) VALUES (?, 'x', ?, ?, ?, ?)`,
    );
    account.run("x:karpathy", "karpathy", "Andrej Karpathy", NOW - 9 * DAY, NOW - DAY);
    account.run("x:sama", "sama", "Sam Altman", NOW - 9 * DAY, NOW - DAY);
    const person = sqlite.prepare(`INSERT INTO people_follows (owner, account_id, enabled, added_at) VALUES (?, ?, 1, ?)`);
    person.run(A, "x:karpathy", NOW - 9 * DAY);
    person.run(A, "x:sama", NOW - 9 * DAY);
    person.run(B, "x:karpathy", NOW - 4 * DAY);

    const source = sqlite.prepare(`INSERT INTO news_sources (id, kind, title, url, added_at) VALUES (?, 'rss', ?, ?, ?)`);
    source.run("rss:openai.com/news/rss.xml", "OpenAI News", "https://openai.com/news/rss.xml", NOW - 9 * DAY);
    source.run("rss:techcrunch.com/feed", "TechCrunch", "https://techcrunch.com/feed", NOW - 9 * DAY);
    const follow = sqlite.prepare(`INSERT INTO news_follows (owner, source_id, enabled, added_at) VALUES (?, ?, 1, ?)`);
    follow.run(A, "rss:openai.com/news/rss.xml", NOW - 9 * DAY);
    follow.run(A, "rss:techcrunch.com/feed", NOW - 9 * DAY);

    // Те, що вже лежало до дзвіночка.
    const oldPost = sqlite.prepare(
      `INSERT INTO people_posts (id, account_id, url, text, published_at, first_seen, seen_at) VALUES (?, ?, '', 'давнє', ?, ?, ?)`,
    );
    oldPost.run("x:1", "x:karpathy", NOW - 2 * DAY, NOW - 2 * DAY, NOW - 2 * DAY);
    const oldStory = sqlite.prepare(
      `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at) VALUES (?, ?, 'давнє', '', ?, ?, ?)`,
    );
    oldStory.run("rss:old", "rss:openai.com/news/rss.xml", NOW - 2 * DAY, NOW - 2 * DAY, NOW - 2 * DAY);
  });
});

afterAll(async () => {
  await api.close();
});

describe("дзвіночок", () => {
  it("без дзвіночків підписки порожні", async () => {
    expect(await inbox(A)).toEqual({
      items: [],
      unread: 0,
      upTo: null,
      following: { people: 0, sources: 0 },
      page: { offset: 0, limit: 50, total: 0 },
    });
  });

  it("вмикається на людині й на джерелі — і видно в їхніх списках", async () => {
    expect(await api.send("PATCH", "/api/people/accounts/x%3Akarpathy", { notify: true, owner: A })).toEqual({
      status: 200,
      body: { ok: true },
    });
    expect(
      (await api.send("PATCH", `/api/news/sources/${encodeURIComponent("rss:openai.com/news/rss.xml")}`, { notify: true, owner: A }))
        .status,
    ).toBe(200);

    const people = (await api.ask(`/api/people?owner=${A}`)).body as PeopleBoard;
    expect(people.accounts.map((a) => [a.handle, a.notify])).toEqual([
      ["karpathy", true],
      ["sama", false],
    ]);
    const sources = (await api.ask(`/api/news/sources?owner=${A}`)).body as NewsSource[];
    expect(sources.find((s) => s.id === "rss:openai.com/news/rss.xml")?.notify).toBe(true);
    expect(sources.find((s) => s.id === "rss:techcrunch.com/feed")?.notify).toBe(false);

    expect((await inbox(A)).following).toEqual({ people: 1, sources: 1 });
    // Дзвіночок свій у кожного каналу.
    expect((await inbox(B)).following).toEqual({ people: 0, sources: 0 });
  });

  it("те, що вже лежало, у підписки не йде", async () => {
    expect((await inbox(A)).unread).toBe(0);
  });

  it("людини чи джерела не зі списку — відмова; без полів — теж", async () => {
    expect((await api.send("PATCH", "/api/people/accounts/x%3Anobody", { notify: true, owner: A })).status).toBe(404);
    expect((await api.send("PATCH", "/api/people/accounts/x%3Akarpathy", { owner: A })).status).toBe(400);
    expect((await api.send("PATCH", "/api/news/sources/hn", { owner: A })).status).toBe(400);
  });
});

describe("що принесли підписки", () => {
  it("нове з дзвіночком — є; без дзвіночка, прибране, повернене старе — ні", async () => {
    post("x:10", "x:karpathy", NOW - 3_600_000, LATER);
    post("x:11", "x:sama", NOW - 3_600_000, LATER); // без дзвіночка
    story("rss:new", "rss:openai.com/news/rss.xml", NOW - 7_200_000, LATER);
    story("rss:tc", "rss:techcrunch.com/feed", NOW - 7_200_000, LATER); // без дзвіночка
    // Обхід прибрав давнє, а стрічка віддала його знову — з новим «уперше побачено».
    story("rss:ancient", "rss:openai.com/news/rss.xml", NOW - 400 * DAY, LATER);
    story("rss:hidden", "rss:openai.com/news/rss.xml", NOW - 7_200_000, LATER);
    api.sqlite.prepare("INSERT INTO news_hidden (owner, story_id) VALUES (?, 'rss:hidden')").run(A);

    const board = await inbox(A);
    expect(board.unread).toBe(2);
    expect(board.upTo).toBe(LATER);
    // Одна мить — свіже за виходом першим.
    expect(board.items.map((i) => i.id)).toEqual(["x:10", "rss:new"]);
    expect(board.items[0]).toMatchObject({
      kind: "post",
      at: LATER,
      post: { id: "x:10", handle: "karpathy", likes: 100, translation: null },
      account: { id: "x:karpathy", notify: true },
    });
    expect(board.items[1]).toMatchObject({
      kind: "story",
      at: LATER,
      story: { id: "rss:new", sourceTitle: "OpenAI News", summary: null },
    });
  });

  it("лише лічильник — без самих постів", async () => {
    const counts = await inbox(A, "&limit=0");
    expect(counts.items).toEqual([]);
    expect(counts.unread).toBe(2);
  });

  it("сусідній канал цього не бачить, хоч людина та сама", async () => {
    expect((await inbox(B)).unread).toBe(0);
  });

  it("повторне «так» дзвіночку мить не скидає", async () => {
    await api.send("PATCH", "/api/people/accounts/x%3Akarpathy", { notify: true, owner: A });
    expect((await inbox(A)).unread).toBe(2);
  });
});

describe("прочитане", () => {
  it("позначене зникає", async () => {
    expect(await api.send("POST", "/api/inbox/read", { items: [{ kind: "post", id: "x:10" }], owner: A })).toEqual({
      status: 200,
      body: { ok: true },
    });
    expect((await inbox(A)).items.map((i) => i.id)).toEqual(["rss:new"]);
  });

  it("«усе прочитано» не накриває принесене після відповіді", async () => {
    story("rss:newer", "rss:openai.com/news/rss.xml", NOW, LATER_STILL);
    expect(await api.send("POST", "/api/inbox/read-all", { upTo: LATER, owner: A })).toEqual({
      status: 200,
      body: { read: 1 },
    });
    const board = await inbox(A);
    expect(board.items.map((i) => i.id)).toEqual(["rss:newer"]);
    expect(board.upTo).toBe(LATER_STILL);
  });

  it("вимкнений дзвіночок забирає своє з підписок", async () => {
    await api.send("PATCH", `/api/news/sources/${encodeURIComponent("rss:openai.com/news/rss.xml")}`, {
      notify: false,
      owner: A,
    });
    expect(await inbox(A)).toMatchObject({ items: [], unread: 0, upTo: null, following: { people: 1, sources: 0 } });
  });

  it("кривий запит — відмова", async () => {
    expect((await api.send("POST", "/api/inbox/read", { items: [], owner: A })).status).toBe(400);
    expect((await api.send("POST", "/api/inbox/read", { items: [{ kind: "video", id: "1" }], owner: A })).status).toBe(400);
    expect((await api.send("POST", "/api/inbox/read-all", { owner: A })).status).toBe(400);
  });

  it("позначка на неіснуюче нічого не ламає", async () => {
    expect((await api.send("POST", "/api/inbox/read", { items: [{ kind: "story", id: "nope" }], owner: A })).status).toBe(200);
  });
});
