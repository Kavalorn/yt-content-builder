import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AnalyticsBoard } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Аналітика каналу на рівні HTTP.
 *
 * Перевіряється тут насамперед те, чого не видно з юніт-тестів: що три нові
 * таблиці справді створюються міграцією й що запити до них працюють. Міграцію
 * для цих таблиць довелось писати руками — drizzle-kit на цій базі пропонував
 * заразом перебудувати половину наявних, — і саме такі, написані руками, мають
 * перевірятись піднятою базою, а не оком.
 *
 * Друга половина — порожній стан. Сторінка відкривається до першого обходу
 * частіше, ніж після нього: саме так її побачать уперше. Вона має пояснити, чого
 * чекати, а не показати нулі, схожі на правду.
 */

let api: Api;

beforeAll(async () => {
  api = await startApi();
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("сторінка аналітики", () => {
  it("відповідає до першого обходу й пояснює, чому порожньо", async () => {
    const { status, body } = await api.ask("/api/analytics");
    const board = body as AnalyticsBoard;

    expect(status).toBe(200);
    // Канал у тимчасовій базі не підключений — і саме це має бути сказано.
    expect(board.ready).toBe(false);
    expect(board.note).toContain("не підключено");
    expect(board.videos).toEqual([]);
    expect(board.history).toEqual([]);
    expect(board.deep).toMatchObject({ state: "off", through: null, since: null });
  });

  it("числа на порожньому каналі — нулі й прочерки, а не вигадки", async () => {
    const board = (await api.ask("/api/analytics")).body as AnalyticsBoard;

    expect(board.live).toMatchObject({ subs: null, subsDay: null, views: 0, viewsDay: null });
    expect(board.pace).toBe(null);
    // Аналітики немає — підсумків і ряду немає теж, а не нулі за вигаданий місяць.
    expect(board.range).toBe(null);
    expect(board.totals).toBe(null);
    expect(board.series).toEqual([]);
    expect(board.sweep).toMatchObject({ running: false, at: null });
  });

  /*
   * Таблиці мають існувати після міграції. Питаємо базу прямо, бо порожня
   * відповідь вище виглядала б однаково і тоді, коли таблиць немає, — помилка
   * просто перетворилась би на порожній список.
   */
  it("таблиці аналітики створені міграцією", () => {
    const names = api.sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => (row as { name: string }).name);

    for (const table of [
      "channel_videos",
      "channel_days",
      "video_days",
      "analytics_channel_days",
      "analytics_video_days",
      "analytics_reach_days",
      "analytics_slices",
      "analytics_sync",
    ]) {
      expect(names).toContain(table);
    }
  });

  /*
   * Обхід без підключеного каналу мусить відмовити словами. Мовчазна згода тут
   * була б гіршою за відмову: кнопка вдавала б роботу, а чисел не з'являлось би.
   */
  it("оновлення без підключеного каналу відмовляє зрозуміло", async () => {
    const { status, body } = await api.send("POST", "/api/analytics/sweep");

    expect(status).toBe(400);
    expect(JSON.stringify(body)).toContain("не підключено");
  });
});

/*
 * Підрахунки на засіяних даних.
 *
 * Обхід сюди не ходить — він упирається в YouTube, — але все, що він робить із
 * принесеним, перевіряється так само: записати два дні й подивитись, що
 * порахувалось. Саме тут живуть числа, які людина читатиме як правду: приріст
 * за добу, темп і відрив від звичайного для каналу.
 */
describe("підрахунки над зібраним", () => {
  const DAY = 86_400_000;
  const CHANNEL = "UC-test";
  const OTHER = "UC-other";

  /** Відео потрібного віку з потрібними переглядами. */
  const video = (id: string, days: number, views: number, channelId = CHANNEL) => ({
    id,
    channelId,
    title: `відео ${id}`,
    publishedAt: Date.now() - days * DAY,
    durationSec: 600,
    views,
    likes: Math.round(views * 0.05),
    comments: Math.round(views * 0.01),
    thumb: null,
    description: null,
    privacy: "public",
    scheduledAt: null,
  });

  let board: (channel?: string | null) => Promise<AnalyticsBoard>;

  /** Канал у списку — без справжньої згоди: обхід сюди не ходить. */
  const addChannel = (id: string, title: string, at: number) =>
    api.sqlite
      .prepare(
        `INSERT INTO youtube_channels (id, title, email, tokens_json, contact_email, connected_at, added_at)
         VALUES (?, ?, ?, ?, '', ?, ?)`,
      )
      .run(id, title, `${id}@example.com`, JSON.stringify({ refreshToken: "r", accessToken: null, expiresAt: 0, scope: "" }), at, at);

  beforeAll(async () => {
    const { ChannelVideoRepository } = await import(
      "../src/contexts/analytics/infrastructure/channel/channel-video.repository"
    );
    const { BoardService } = await import("../src/contexts/analytics/application/board.service");
    const { ViewStats } = await import("../src/contexts/analytics/domain/stats");
    const store = api.get(ChannelVideoRepository);
    const boards = api.get(BoardService);
    board = (channel) => boards.board(channel);
    const { localDay, dayBefore } = ViewStats;

    const now = Date.now();
    const today = localDay(now);
    const yesterday = dayBefore(today);

    addChannel(CHANNEL, "Перший", now - 2 * DAY);
    addChannel(OTHER, "Другий", now - DAY);

    /*
     * Три дозрілі відео з темпами 10, 10 і 40 переглядів за добу. Медіана — 10,
     * тож третє має дати відрив рівно вчетверо. Числа підібрані так, щоб
     * правильну відповідь можна було порахувати в голові.
     */
    const fresh = [video("a", 100, 1000), video("b", 100, 1000), video("c", 100, 4000)];
    const before = [video("a", 100, 900), video("b", 100, 1000), video("c", 100, 3500)];

    store.save(CHANNEL, fresh, new Map([["c", "job-1"]]), new Map(), now);
    store.saveVideoDays(yesterday, now - DAY, before);
    store.saveVideoDays(today, now, fresh);
    store.saveChannelDay({ channelId: CHANNEL, day: yesterday, ts: now - DAY, subs: 1200, views: 5400, videoCount: 3 });
    store.saveChannelDay({ channelId: CHANNEL, day: today, ts: now, subs: 1240, views: 6000, videoCount: 3 });

    /*
     * Другий канал — з числами на порядок більшими. Якщо вони хоч десь
     * просочаться в перший, це видно одразу: і в підсумку, і в медіані.
     */
    const theirs = [video("z", 100, 900_000, OTHER)];
    store.save(OTHER, theirs, new Map(), new Map(), now);
    store.saveVideoDays(today, now, theirs);
    store.saveChannelDay({ channelId: OTHER, day: today, ts: now, subs: 90_000, views: 900_000, videoCount: 1 });
  });

  it("приріст за добу — різниця з учорашнім знімком", async () => {
    const b = await board();
    expect(b.live.subsDay).toBe(40);
    expect(b.live.viewsDay).toBe(600);
    expect(b.videos.find((v) => v.id === "a")?.dayViews).toBe(100);
    // Відео, яке не зрушило, має показати нуль, а не прочерк: нуль — теж відповідь.
    expect(b.videos.find((v) => v.id === "b")?.dayViews).toBe(0);
  });

  it("темп — перегляди за добу життя", async () => {
    const b = await board();
    expect(b.videos.find((v) => v.id === "a")?.perDay).toBeCloseTo(10, 1);
    expect(b.videos.find((v) => v.id === "c")?.perDay).toBeCloseTo(40, 1);
  });

  it("відрив рахується від медіани каналу, а не від середнього", async () => {
    const b = await board();
    // Середнє тут 20, медіана 10 — і саме медіана дає чесну четвірку.
    expect(b.pace).toBeCloseTo(10, 1);
    expect(b.videos.find((v) => v.id === "c")?.outlier).toBeCloseTo(4, 1);
  });

  it("видно, яке відео зробив конвеєр", async () => {
    const b = await board();
    expect(b.videos.find((v) => v.id === "c")?.jobId).toBe("job-1");
    expect(b.videos.find((v) => v.id === "a")?.jobId).toBe(null);
  });

  it("лічильники відео — такі, як їх віддав YouTube", async () => {
    const b = await board();
    expect(b.videos.find((v) => v.id === "a")).toMatchObject({ views: 1000, likes: 50, comments: 10 });
  });

  /*
   * Без згоди на аналітику сторінка живе лічильниками — і каже, чого бракує,
   * замість того щоб показати порожні підсумки як нулі.
   */
  it("без аналітики — лише лічильники й пояснення чому", async () => {
    const b = await board();
    expect(b.deep.state).toBe("consent");
    expect(b.totals).toBe(null);
    expect(b.videos.find((v) => v.id === "a")).toMatchObject({ period: null, lifetime: null, launch: null });
  });

  it("історія стала кривою на два дні", async () => {
    const b = await board();
    expect(b.history).toHaveLength(2);
    expect(b.history.at(-1)).toMatchObject({ subs: 1240, views: 6000 });
  });

  it("без імені показується обраний канал — перший підключений", async () => {
    const b = await board();
    expect(b.channel?.id).toBe(CHANNEL);
    expect(b.channel?.email).toBe(`${CHANNEL}@example.com`);
  });

  it("числа двох каналів не змішуються", async () => {
    const mine = await board(CHANNEL);
    expect(mine.videos.map((v) => v.id).sort()).toEqual(["a", "b", "c"]);
    expect(mine.live.subs).toBe(1240);

    const theirs = await board(OTHER);
    expect(theirs.channel?.title).toBe("Другий");
    expect(theirs.videos.map((v) => v.id)).toEqual(["z"]);
    expect(theirs.live).toMatchObject({ subs: 90_000, views: 900_000 });
    // Учора в другого каналу знімка не було — приросту нема з чим рахувати.
    expect(theirs.live.subsDay).toBe(null);
  });
});
