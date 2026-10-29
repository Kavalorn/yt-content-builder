import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AnalyticsBoard, AnalyticsVideoDetail } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Аналітика вглиб: від кнопки «оновити» до чисел на сторінці.
 *
 * Google підмінений цілком — Data API, Analytics і Reporting, — і відповідає
 * так, як відповідав би справжній: заголовки колонок і рядки масивами, звіти
 * CSV, відмова з посиланням на ввімкнення API. Перевіряється не Google, а те,
 * що ми з його відповідями робимо: що лягає в базу, що з цього рахується, що
 * людина прочитає, коли чогось бракує.
 *
 * Час заморожений на 15 березня 2026 (12:00 UTC — у Каліфорнії ще ранок того
 * ж дня); аналітика в підміні, як і справжня, відстає — останній день із
 * числами 13 березня.
 */

let api: Api;

const CH = "UC-deepdeepdeepdeepdeep01";
const OFF = "UC-noscopenoscopenoscope1";
const DISABLED = "UC-disableddisableddisab1";
/** Грошовий скоуп є, але каналу немає в Партнерській програмі — Google відповідає 403. */
const POOR = "UC-notpartnernotpartner1";
/** Аналітика є, грошового скоупу — ні. */
const NOMONEY = "UC-nomoneynomoneynomone1";

const ANALYTICS = "https://www.googleapis.com/auth/yt-analytics.readonly";
const REVENUE = "https://www.googleapis.com/auth/yt-analytics-monetary.readonly";
const THROUGH = "2026-03-13";

/** Монетизація каналу — з цього дня; до нього Google віддає нулі. */
const MONETIZED_FROM = "2026-03-01";
/** Доларів на тисячу переглядів. */
const RPM = 2;

type FakeVideo = {
  id: string;
  title: string;
  publishedAt: string;
  duration: string;
  views: number;
  /** Перегляди в день виходу; далі кожен день на десяту частину менше. */
  start: number;
  description?: string;
  publishAt?: string;
};

const VIDEOS: FakeVideo[] = [
  { id: "vid-a", title: "Старе", publishedAt: "2026-01-10T18:00:00Z", duration: "PT8M", views: 900, start: 60 },
  { id: "vid-b", title: "Середнє", publishedAt: "2026-02-01T18:00:00Z", duration: "PT6M", views: 500, start: 40 },
  { id: "vid-c", title: "Лютневе", publishedAt: "2026-02-20T18:00:00Z", duration: "PT7M", views: 400, start: 50 },
  {
    id: "vid-d",
    title: "Свіже",
    publishedAt: "2026-03-10T18:00:00Z",
    duration: "PT10M",
    views: 700,
    start: 200,
    description: "Про що це.\n\n0:00 Вступ\n1:00 Проблема\n5:00 Рішення\n9:00 Висновки",
  },
  {
    id: "vid-e",
    title: "Заплановане",
    publishedAt: "2026-03-14T10:00:00Z",
    duration: "PT5M",
    views: 0,
    start: 0,
    publishAt: "2026-03-20T15:00:00Z",
  },
];

// ── підміна Google ──────────────────────────────────────────────────────────

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const addDays = (day: string, n: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Перегляди відео в день `day`: з дня виходу щодня на десяту частину менше. */
function videoViews(video: FakeVideo, day: string): number {
  const published = video.publishedAt.slice(0, 10);
  if (day < published) return 0;
  const age = Math.round((Date.parse(day) - Date.parse(published)) / 86_400_000);
  return Math.round(video.start * 0.9 ** age) + 1;
}

/** Гроші дня: рядок є й до монетизації — нулями, як віддає Google. */
function revenueRow(day: string, views: number) {
  const revenue = day >= MONETIZED_FROM ? (views * RPM) / 1000 : 0;
  return {
    day,
    estimatedRevenue: revenue,
    estimatedAdRevenue: revenue * 0.9,
    estimatedRedPartnerRevenue: revenue * 0.1,
    grossRevenue: revenue * 1.8,
    monetizedPlaybacks: revenue ? views : 0,
    adImpressions: revenue ? views * 2 : 0,
  };
}

/** Відповідь Analytics API: колонки в тому порядку, у якому їх попросили. */
function analyticsReport(url: URL) {
  const p = url.searchParams;
  const dims = (p.get("dimensions") ?? "").split(",").filter(Boolean);
  const metrics = (p.get("metrics") ?? "").split(",");
  const filters = p.get("filters") ?? "";
  const video = VIDEOS.find((v) => filters.includes(`video==${v.id}`));
  const names = [...dims, ...metrics];

  let rows: Record<string, string | number>[] = [];
  const dim = dims[0];

  if (dim === "day" && metrics.includes("estimatedRevenue")) {
    const end = p.get("endDate")! < THROUGH ? p.get("endDate")! : THROUGH;
    rows = eachDay(p.get("startDate")!, end).map((day) =>
      revenueRow(day, video ? videoViews(video, day) : VIDEOS.reduce((s, v) => s + videoViews(v, day), 0)),
    );
  } else if (dim === "day") {
    const end = p.get("endDate")! < THROUGH ? p.get("endDate")! : THROUGH;
    rows = eachDay(p.get("startDate")!, end)
      .map((day) => {
        const views = video ? videoViews(video, day) : VIDEOS.reduce((s, v) => s + videoViews(v, day), 0);
        return {
          day,
          views,
          estimatedMinutesWatched: views * 3,
          averageViewDuration: 180,
          averageViewPercentage: 40,
          subscribersGained: Math.round(views / 20),
          subscribersLost: 1,
          likes: Math.round(views / 10),
          comments: 1,
          shares: 0,
        };
      })
      .filter((r) => r.views > 0);
  } else if (dim === "insightTrafficSourceType") {
    rows = [
      { insightTrafficSourceType: "YT_SEARCH", views: 600, estimatedMinutesWatched: 1800 },
      { insightTrafficSourceType: "RELATED_VIDEO", views: 300, estimatedMinutesWatched: 900 },
      { insightTrafficSourceType: "SUBSCRIBER", views: 100, estimatedMinutesWatched: 400 },
    ];
  } else if (dim === "insightTrafficSourceDetail") {
    if (filters.includes("YT_SEARCH")) {
      rows = [
        { insightTrafficSourceDetail: "remotion tutorial", views: 120, estimatedMinutesWatched: 400 },
        { insightTrafficSourceDetail: "react video", views: 60, estimatedMinutesWatched: 150 },
      ];
    } else if (filters.includes("EXT_URL")) {
      rows = [{ insightTrafficSourceDetail: "reddit.com", views: 30, estimatedMinutesWatched: 60 }];
    } else {
      rows = [
        { insightTrafficSourceDetail: "vid-a", views: 50, estimatedMinutesWatched: 100 },
        { insightTrafficSourceDetail: "foreign-1", views: 40, estimatedMinutesWatched: 90 },
      ];
    }
  } else if (dim === "country") {
    rows = [
      { country: "UA", views: 500, estimatedMinutesWatched: 1500, averageViewPercentage: 42 },
      { country: "US", views: 300, estimatedMinutesWatched: 700, averageViewPercentage: 31 },
    ];
  } else if (dim === "ageGroup") {
    rows = [
      { ageGroup: "age25-34", gender: "male", viewerPercentage: 60 },
      { ageGroup: "age18-24", gender: "male", viewerPercentage: 25 },
      { ageGroup: "age25-34", gender: "female", viewerPercentage: 15 },
    ];
  } else if (dim === "deviceType") {
    rows = [
      { deviceType: "DESKTOP", views: 700, estimatedMinutesWatched: 2400 },
      { deviceType: "MOBILE", views: 300, estimatedMinutesWatched: 500 },
    ];
  } else if (dim === "subscribedStatus") {
    rows = [
      { subscribedStatus: "UNSUBSCRIBED", views: 800, estimatedMinutesWatched: 2000, averageViewPercentage: 35 },
      { subscribedStatus: "SUBSCRIBED", views: 200, estimatedMinutesWatched: 900, averageViewPercentage: 55 },
    ];
  } else if (dim === "elapsedVideoTimeRatio") {
    // Рівний спад і обрив на половині — у «Свіжого» це розділ «Рішення» (5:00 із 10:00).
    rows = Array.from({ length: 100 }, (_, i) => {
      const at = (i + 1) / 100;
      return {
        elapsedVideoTimeRatio: at,
        audienceWatchRatio: 1 - at * 0.5 - (at > 0.5 ? 0.2 : 0),
        relativeRetentionPerformance: at < 0.3 ? 0.7 : 0.4,
      };
    });
  }

  return json({
    kind: "youtubeAnalytics#resultTable",
    columnHeaders: names.map((name) => ({ name })),
    rows: rows.map((row) => names.map((name) => row[name] ?? 0)),
  });
}

const REPORTS = [
  {
    id: "r1",
    jobId: "job-1",
    startTime: "2026-03-12T07:00:00Z",
    endTime: "2026-03-13T07:00:00Z",
    createTime: "2026-03-13T20:00:00Z",
    downloadUrl: "https://youtubereporting.googleapis.com/v1/media/r1?alt=media",
  },
  {
    id: "r2",
    jobId: "job-1",
    startTime: "2026-03-13T07:00:00Z",
    endTime: "2026-03-14T07:00:00Z",
    createTime: "2026-03-14T20:00:00Z",
    downloadUrl: "https://youtubereporting.googleapis.com/v1/media/r2?alt=media",
  },
];

const CSV: Record<string, string> = {
  r1: [
    "date,channel_id,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr",
    `20260312,${CH},vid-a,1000,0.05`,
    `20260312,${CH},vid-d,500,0.1`,
  ].join("\n"),
  r2: [
    "date,channel_id,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr",
    `20260313,${CH},vid-d,1500,0.08`,
  ].join("\n"),
};

const videoItem = (v: FakeVideo) => ({
  id: v.id,
  snippet: {
    channelId: CH,
    title: v.title,
    description: v.description ?? "",
    publishedAt: v.publishedAt,
    thumbnails: { medium: { url: `https://i.ytimg.com/${v.id}.jpg` } },
  },
  contentDetails: { duration: v.duration },
  statistics: { viewCount: String(v.views), likeCount: "10", commentCount: "2" },
  status: { privacyStatus: v.publishAt ? "private" : "public", publishAt: v.publishAt },
});

/** Усі запити до Google — для перевірок «що питали, а чого ні». */
const asked: { url: string; method: string; token: string }[] = [];

function google(input: RequestInfo | URL, init?: RequestInit): Response | null {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  const method = init?.method ?? "GET";
  const token = String((init?.headers as Record<string, string> | undefined)?.authorization ?? "");
  asked.push({ url: url.href, method, token });

  // Канал, у чийого проєкту API вимкнено, — так, як відповідає Google.
  if (token.includes(DISABLED) && url.hostname !== "www.googleapis.com") {
    return json(
      {
        error: {
          code: 403,
          message:
            "YouTube Analytics API has not been used in project 123456 before or it is disabled. Enable it by visiting https://console.developers.google.com/apis/api/youtubeanalytics.googleapis.com/overview?project=123456 then retry.",
          status: "PERMISSION_DENIED",
          errors: [{ reason: "accessNotConfigured" }],
          details: [
            {
              "@type": "type.googleapis.com/google.rpc.ErrorInfo",
              reason: "SERVICE_DISABLED",
              metadata: {
                activationUrl:
                  "https://console.developers.google.com/apis/api/youtubeanalytics.googleapis.com/overview?project=123456",
              },
            },
          ],
        },
      },
      403,
    );
  }

  // Канал поза Партнерською програмою: на гроші — голий 403, решта звітів працює.
  if (token.includes(POOR) && url.searchParams.get("metrics")?.includes("estimatedRevenue")) {
    return json(
      { error: { code: 403, message: "Forbidden", errors: [{ message: "Forbidden", domain: "global", reason: "forbidden" }] } },
      403,
    );
  }

  if (url.hostname === "youtubeanalytics.googleapis.com") return analyticsReport(url);

  if (url.hostname === "youtubereporting.googleapis.com") {
    if (url.pathname === "/v1/jobs" && method === "POST") {
      return json({ id: "job-1", reportTypeId: "channel_reach_basic_a1", createTime: "2026-03-13T12:00:00Z" });
    }
    if (url.pathname === "/v1/jobs") return json({});
    if (url.pathname === "/v1/jobs/job-1/reports") return json({ reports: REPORTS });
    const media = /\/v1\/media\/(\w+)/.exec(url.pathname);
    if (media) return new Response(CSV[media[1]!] ?? "", { status: 200, headers: { "content-type": "text/csv" } });
  }

  if (url.pathname.endsWith("/youtube/v3/channels")) {
    const id = url.searchParams.get("id");
    return json({
      items: [
        {
          id,
          snippet: { title: id === CH ? "Глибокий" : "Інший" },
          contentDetails: { relatedPlaylists: { uploads: `UU${id}` } },
          statistics: { subscriberCount: "512", viewCount: "68000", videoCount: "4" },
        },
      ],
    });
  }
  if (url.pathname.endsWith("/youtube/v3/playlistItems")) {
    return json({ items: VIDEOS.map((v) => ({ contentDetails: { videoId: v.id } })) });
  }
  if (url.pathname.endsWith("/youtube/v3/videos")) {
    const ids = (url.searchParams.get("id") ?? "").split(",");
    const items = ids.map((id) => {
      const own = VIDEOS.find((v) => v.id === id);
      if (own) return videoItem(own);
      return {
        id,
        snippet: { channelId: "UC-other", title: "Чуже відео", publishedAt: "2025-01-01T00:00:00Z" },
        contentDetails: { duration: "PT3M" },
        statistics: { viewCount: "1" },
      };
    });
    return json({ items });
  }

  return null;
}

/** Канал у базі — так, ніби згоду вже видали; `scope` — на що саме. */
function seedChannel(id: string, title: string, scope: string, addedAt: number) {
  api.sqlite
    .prepare(
      `INSERT INTO youtube_channels (id, title, tokens_json, connected_at, added_at) VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      title,
      JSON.stringify({
        refreshToken: `refresh-${id}`,
        accessToken: `access-${id}`,
        expiresAt: Date.now() + 3_600_000,
        scope,
      }),
      addedAt,
      addedAt,
    );
}

const boardOf = async (channel: string, period = "28") =>
  (await api.ask(`/api/analytics?channel=${channel}&period=${period}`)).body as AnalyticsBoard;

/** Дочекатись, поки фонове завантаження аналітики закінчиться. */
async function settled(channel: string): Promise<AnalyticsBoard> {
  for (let i = 0; i < 200; i += 1) {
    const board = await boardOf(channel);
    if (!board.deep.running && board.deep.at !== null) return board;
    if (!board.deep.running && board.deep.note && board.deep.state !== "waiting") return board;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("аналітика не завантажилась");
}

beforeAll(async () => {
  api = await startApi();
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.includes("googleapis.com")) {
      const res = google(input, init);
      if (!res) throw new Error(`тест не чекав запиту до ${url}`);
      return Promise.resolve(res);
    }
    return real(input as never, init);
  });

  seedChannel(CH, "Глибокий", `https://www.googleapis.com/auth/youtube ${ANALYTICS} ${REVENUE}`, 1);
  seedChannel(OFF, "Без аналітики", "https://www.googleapis.com/auth/youtube", 2);
  seedChannel(DISABLED, "Вимкнений API", `https://www.googleapis.com/auth/youtube ${ANALYTICS}`, 3);
  seedChannel(POOR, "Без партнерки", `https://www.googleapis.com/auth/youtube ${ANALYTICS} ${REVENUE}`, 4);
  seedChannel(NOMONEY, "Без грошей", `https://www.googleapis.com/auth/youtube ${ANALYTICS}`, 5);
}, 60_000);

afterAll(async () => {
  vi.restoreAllMocks();
  await api?.close();
});

describe("згода без аналітики", () => {
  it("каже перепідключити й у Google за аналітикою не ходить", async () => {
    const before = asked.length;
    const res = await api.send("POST", "/api/analytics/sweep", { channel: OFF });
    expect(res.status).toBe(200);
    expect((res.body as { deep: boolean }).deep).toBe(false);

    const board = await boardOf(OFF);
    expect(board.channel?.canAnalyze).toBe(false);
    expect(board.deep.state).toBe("consent");
    expect(board.deep.note).toContain("згоду");
    // Лічильники знялись, як і раніше, — а аналітики ніхто не питав.
    expect(board.videos.length).toBe(VIDEOS.length);
    const analytics = asked.slice(before).filter((a) => !a.url.includes("www.googleapis.com"));
    expect(analytics).toEqual([]);
  });
});

describe("завантаження аналітики", () => {
  let board: AnalyticsBoard;

  beforeAll(async () => {
    const res = await api.send("POST", "/api/analytics/sweep", { channel: CH });
    expect(res.status).toBe(200);
    expect((res.body as { deep: boolean }).deep).toBe(true);
    board = await settled(CH);
  }, 30_000);

  it("історія каналу — до останнього дня, за який у Google є числа", () => {
    expect(board.deep).toMatchObject({ state: "ok", through: THROUGH, since: "2026-01-10" });
    expect(board.range).toMatchObject({ period: "28", to: THROUGH, days: 28 });
    expect(board.series).toHaveLength(28);
    expect(board.prevSeries).toHaveLength(28);
    expect(board.series.at(-1)!.day).toBe(THROUGH);
  });

  it("підсумки проміжку збігаються з рядом по днях", () => {
    const sum = board.series.reduce((s, p) => s + p.views, 0);
    expect(board.totals!.views).toBe(sum);
    expect(board.totals!.minutes).toBe(sum * 3);
    expect(board.totals!.avgViewPct).toBeCloseTo(0.4);
    expect(board.prevTotals!.views).toBeGreaterThan(0);
  });

  it("покази — зі звітів, CTR через кліки, і лише за покриті дні", () => {
    expect(board.deep.reach).toMatchObject({ state: "ok", since: "2026-03-12", through: THROUGH });
    expect(board.totals!.impressions).toBe(3000);
    expect(board.totals!.ctr).toBeCloseTo((50 + 50 + 120) / 3000);
    expect(board.totals!.reachDays).toBe(2);
    // Попередній місяць звітом не покритий — там невідомо, а не нуль.
    expect(board.prevTotals!.impressions).toBeNull();
    expect(board.series.at(-3)!.impressions).toBeNull();
    expect(board.series.at(-1)!.impressions).toBe(1500);
  });

  it("дохід — по днях, RPM і CPM рахуються із сум", () => {
    expect(board.channel?.canSeeRevenue).toBe(true);
    expect(board.deep.revenue).toMatchObject({ state: "ok", since: "2026-01-10", through: THROUGH });
    const earned = board.series.filter((p) => p.day >= MONETIZED_FROM).reduce((s, p) => s + p.views, 0);
    const expected = (earned * RPM) / 1000;
    expect(board.totals!.revenue).toBeCloseTo(expected);
    expect(board.totals!.adRevenue).toBeCloseTo(expected * 0.9);
    expect(board.totals!.premiumRevenue).toBeCloseTo(expected * 0.1);
    expect(board.totals!.rpm).toBeCloseTo((expected / board.totals!.views) * 1000);
    expect(board.totals!.playbackCpm).toBeCloseTo(3.6);
    expect(board.totals!.revenueDays).toBe(28);
    // До монетизації день покритий звітом — там нуль, а не невідомо.
    expect(board.series[0]!.revenue).toBe(0);
    expect(board.series.at(-1)!.revenue).toBeCloseTo((board.series.at(-1)!.views * RPM) / 1000);
    expect(board.prevTotals!.revenue).toBe(0);
  });

  it("дохід відео — лише від першого дня, коли канал заробив", () => {
    const fresh = board.videos.find((v) => v.id === "vid-d")!;
    const own = ["2026-03-10", "2026-03-11", "2026-03-12", THROUGH].reduce((s, d) => s + videoViews(VIDEOS[3]!, d), 0);
    expect(fresh.lifetime!.revenue).toBeCloseTo((own * RPM) / 1000);
    expect(fresh.lifetime!.rpm).toBeCloseTo(RPM);

    const old = asked
      .map((a) => new URL(a.url).searchParams)
      .find((p) => p.get("metrics")?.includes("estimatedRevenue") && p.get("filters") === "video==vid-a");
    expect(old?.get("startDate")).toBe(MONETIZED_FROM);
  });

  it("мітки виходу відео — лише те, що вийшло в проміжку", () => {
    expect(board.uploads.map((u) => u.id)).toEqual(["vid-c", "vid-d"]);
  });

  it("у кожного відео — проміжок, увесь час, старт і утримання", () => {
    const fresh = board.videos.find((v) => v.id === "vid-d")!;
    expect(fresh.period!.views).toBeGreaterThan(0);
    expect(fresh.lifetime!.impressions).toBe(2000);
    expect(fresh.launch).toMatchObject({ days: 4 });
    // Свіже стартувало вчетверо сильніше за інших.
    expect(fresh.launch!.ratio).toBeGreaterThan(3);
    expect(fresh.hold30).toBeCloseTo(1 - (30 / 600) * 0.5, 2);
  });

  it("заплановане відео — у списку, але без чисел і без запитів про нього", () => {
    const planned = board.videos.find((v) => v.id === "vid-e")!;
    expect(planned.scheduledAt).toBe(Date.parse("2026-03-20T15:00:00Z"));
    expect(planned.period).toBeNull();
    expect(planned.launch).toBeNull();
    expect(asked.some((a) => a.url.includes("vid-e") && a.url.includes("youtubeanalytics"))).toBe(false);
  });

  it("джерела: типи, запити від усього пошуку, сусідні відео з назвами", () => {
    const traffic = board.traffic!;
    expect(traffic.sources[0]).toMatchObject({ key: "YT_SEARCH", label: "Пошук YouTube", share: 0.6 });
    expect(traffic.search[0]).toMatchObject({ label: "remotion tutorial", share: 0.2 });
    expect(traffic.external[0]!.url).toBe("https://reddit.com");
    expect(traffic.suggested.map((s) => s.label)).toEqual(["Старе", "Чуже відео"]);
  });

  it("аудиторія: країни, вік, стать, пристрої, підписані", () => {
    const audience = board.audience!;
    expect(audience.countries[0]).toMatchObject({ key: "UA", label: "Україна", avgViewPct: 0.42 });
    expect(audience.ages.map((a) => a.label)).toEqual(["18–24", "25–34"]);
    expect(audience.ages[1]!.share).toBeCloseTo(0.75);
    expect(audience.genders[0]).toMatchObject({ key: "male", label: "Чоловіки" });
    expect(audience.devices[0]!.label).toBe("Комп'ютер");
    expect(audience.subscribed.find((s) => s.key === "SUBSCRIBED")!.avgViewPct).toBeCloseTo(0.55);
  });

  it("задачу на звіт про покази заведено один раз", () => {
    const created = asked.filter((a) => a.method === "POST" && a.url.includes("youtubereporting"));
    expect(created).toHaveLength(1);
  });

  it("7 днів — сім точок і попередній тиждень", async () => {
    const week = await boardOf(CH, "7");
    expect(week.series).toHaveLength(7);
    expect(week.range).toMatchObject({ from: "2026-03-07", to: THROUGH });
    expect(week.range!.prev).toEqual({ from: "2026-02-28", to: "2026-03-06" });
    expect(week.traffic).not.toBeNull();
  });

  it("увесь час — без порівняння", async () => {
    const all = await boardOf(CH, "all");
    expect(all.range).toMatchObject({ from: "2026-01-10", prev: null });
    expect(all.prevTotals).toBeNull();
  });

  it("невідомий проміжок — відмова словами", async () => {
    const res = await api.ask(`/api/analytics?channel=${CH}&period=14`);
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("проміжок");
  });
});

describe("сторінка відео", () => {
  it("старт проти типового, утримання з розділами, джерела, дні від виходу", async () => {
    const res = await api.ask("/api/analytics/videos/vid-d");
    expect(res.status).toBe(200);
    const detail = res.body as AnalyticsVideoDetail;

    expect(detail.video.title).toBe("Свіже");
    expect(detail.series.map((p) => p.day)).toEqual(["2026-03-10", "2026-03-11", "2026-03-12", THROUGH]);
    expect(detail.launch!.days).toHaveLength(28);
    expect(detail.launch!.days[3]!.views).not.toBeNull();
    expect(detail.launch!.days[4]!.views).toBeNull();

    const retention = detail.retention!;
    expect(retention.chapters.map((c) => c.title)).toEqual(["Вступ", "Проблема", "Рішення", "Висновки"]);
    expect(retention.drops[0]).toMatchObject({ at: 300, chapter: "Рішення" });
    expect(retention.aboveTypical).toBeCloseTo(0.29);

    expect(detail.traffic!.sources[0]!.key).toBe("YT_SEARCH");
    expect(detail.traffic!.search[0]!.label).toBe("remotion tutorial");
  });

  it("невідоме відео — 404 словами", async () => {
    const res = await api.ask("/api/analytics/videos/nope");
    expect(res.status).toBe(404);
  });
});

describe("API вимкнено в проєкті", () => {
  it("каже, де саме його ввімкнути, — посиланням від Google", async () => {
    await api.send("POST", "/api/analytics/sweep", { channel: DISABLED });
    const board = await settled(DISABLED);

    expect(board.deep.state).toBe("api");
    expect(board.deep.note).toContain("YouTube Analytics API");
    expect(board.deep.enableUrl).toContain("youtubeanalytics.googleapis.com");
    expect(board.deep.enableUrl).toContain("project=123456");
    expect(board.totals).toBeNull();
  });
});

describe("канал поза Партнерською програмою", () => {
  it("дохід — «partner», а решта аналітики на місці", async () => {
    await api.send("POST", "/api/analytics/sweep", { channel: POOR });
    const board = await settled(POOR);

    expect(board.deep.state).toBe("ok");
    expect(board.deep.revenue.state).toBe("partner");
    expect(board.deep.revenue.note).toContain("Партнерській");
    expect(board.totals!.views).toBeGreaterThan(0);
    expect(board.totals!.revenue).toBeNull();
  });
});

describe("згода без грошового скоупу", () => {
  it("про дохід Google не питають і просять нову згоду", async () => {
    const before = asked.length;
    await api.send("POST", "/api/analytics/sweep", { channel: NOMONEY });
    const board = await settled(NOMONEY);

    expect(board.deep.state).toBe("ok");
    expect(board.deep.revenue.state).toBe("consent");
    expect(asked.slice(before).filter((a) => a.url.includes("estimatedRevenue"))).toEqual([]);
  });
});
