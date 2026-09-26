import { describe, expect, it } from "vitest";
import { VideoChapters } from "./chapters";
import { GoogleFailureKinds } from "./failure";
import { AnalyticsLabels } from "./labels";
import { ReachReport } from "./reach";
import { AnalyticsSlices } from "./slices";

/**
 * Те, що приходить від Google і з опису відео, — і як воно читається.
 *
 * Помилка розбору тут коштує дорого: звіт про покази Google віддає рівно раз,
 * і день, який ми не так прочитали, не повернеться. А причина відмови,
 * прочитана не так, відправить людину натискати не ту кнопку.
 */

describe("розділи з опису", () => {
  it("читає мітки на початку рядків у різних записах", () => {
    const description = [
      "Про що це відео.",
      "",
      "Таймкоди:",
      "0:00 Вступ",
      "1:12 - Проблема",
      "(3:05) Рішення",
      "1:02:03 — Післямова",
      "Посилання: https://example.com",
    ].join("\n");
    expect(VideoChapters.parse(description, 4000)).toEqual([
      { at: 0, title: "Вступ" },
      { at: 72, title: "Проблема" },
      { at: 185, title: "Рішення" },
      { at: 3723, title: "Післямова" },
    ]);
  });

  it("відкидає мітки назад і за кінець відео", () => {
    const description = "0:00 A\n2:00 B\n1:00 назад\n9:00 за кінцем";
    expect(VideoChapters.parse(description, 300)).toEqual([
      { at: 0, title: "A" },
      { at: 120, title: "B" },
    ]);
  });

  it("одна мітка — не розділи", () => {
    expect(VideoChapters.parse("дивіться з 2:30", 600)).toEqual([]);
    expect(VideoChapters.parse("2:30 одна", 600)).toEqual([]);
    expect(VideoChapters.parse(null, 600)).toEqual([]);
  });
});

describe("звіт про покази", () => {
  const csv = [
    "date,channel_id,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr",
    "20260314,UC1,v1,1000,0.05",
    "20260314,UC1,v2,200,0.1",
    "20260314,UC1,v1,1000,0.03",
  ].join("\n");

  it("читає частку, а дату — як день", () => {
    const rows = ReachReport.parseCsv(csv);
    const v2 = rows.find((r) => r.videoId === "v2")!;
    expect(v2).toEqual({ day: "2026-03-14", videoId: "v2", impressions: 200, ctr: 0.1 });
  });

  it("зводить рядки того самого відео через кліки", () => {
    const v1 = ReachReport.parseCsv(csv).find((r) => r.videoId === "v1")!;
    expect(v1.impressions).toBe(2000);
    expect(v1.ctr).toBeCloseTo((50 + 30) / 2000);
  });

  it("CTR у відсотках не перетворюється на 450 %", () => {
    const [row] = ReachReport.parseCsv("date,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr\n20260314,v1,100,4.5");
    expect(row!.ctr).toBeCloseTo(0.045);
  });

  it("порожній звіт — порожньо, без колонок — відмова", () => {
    expect(ReachReport.parseCsv("")).toEqual([]);
    expect(ReachReport.parseCsv("date,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr\n")).toEqual([]);
    expect(() => ReachReport.parseCsv("date,views\n20260314,5")).toThrow(/колонок/);
  });

  /* Звіт покриває тихоокеанську добу; початок приходить в UTC — і влітку, і взимку. */
  it("доба звіту — за його початком, і влітку, і взимку", () => {
    expect(ReachReport.dayOf("2026-07-20T07:00:00Z")).toBe("2026-07-20");
    expect(ReachReport.dayOf("2026-01-20T08:00:00Z")).toBe("2026-01-20");
  });
});

describe("причина відмови Google", () => {
  it("вимкнений API впізнається і за кодом, і за текстом", () => {
    expect(GoogleFailureKinds.classify(403, "accessNotConfigured", "")).toBe("api");
    expect(GoogleFailureKinds.classify(403, "SERVICE_DISABLED", "")).toBe("api");
    expect(
      GoogleFailureKinds.classify(403, null, "YouTube Analytics API has not been used in project 123 before or it is disabled."),
    ).toBe("api");
  });

  it("згода без аналітики — перепідключення, а не API", () => {
    expect(GoogleFailureKinds.classify(403, "insufficientPermissions", "")).toBe("consent");
    expect(GoogleFailureKinds.classify(403, null, "Request had insufficient authentication scopes.")).toBe("consent");
  });

  it("квота, частота, згода, відсутність — кожне своє", () => {
    expect(GoogleFailureKinds.classify(403, "quotaExceeded", "")).toBe("quota");
    expect(GoogleFailureKinds.classify(429, null, "")).toBe("rate");
    expect(GoogleFailureKinds.classify(401, null, "")).toBe("auth");
    expect(GoogleFailureKinds.classify(404, null, "")).toBe("missing");
    expect(GoogleFailureKinds.classify(500, null, "boom")).toBe("other");
  });

  it("словами — з назвою сервісу", () => {
    expect(GoogleFailureKinds.describe("api", "YouTube Reporting API", "")).toContain("YouTube Reporting API");
    expect(GoogleFailureKinds.describe("consent", "x", "")).toContain("перепідключіть");
  });
});

describe("розклади", () => {
  it("назви людською мовою; невідомий код лишається кодом", () => {
    expect(AnalyticsLabels.traffic("YT_SEARCH")).toBe("Пошук YouTube");
    expect(AnalyticsLabels.traffic("SOMETHING_NEW")).toBe("SOMETHING_NEW");
    expect(AnalyticsLabels.age("age25-34")).toBe("25–34");
    expect(AnalyticsLabels.age("age65-")).toBe("65+");
    expect(AnalyticsLabels.country("UA")).toBe("Україна");
    expect(AnalyticsLabels.country("ZZ")).toBe("Невідомо");
  });

  it("частки від більшого, сума — одиниця", () => {
    const shares = AnalyticsSlices.sharesOf(
      [
        { key: "a", views: 10, minutes: 1 },
        { key: "b", views: 30, minutes: 1 },
      ],
      (r) => r.key,
    );
    expect(shares.map((s) => s.key)).toEqual(["b", "a"]);
    expect(shares[0]!.share).toBe(0.75);
  });

  /*
   * Google віддає 25 найбільших запитів. Частка від суми цих двадцяти п'яти
   * була б більшою, ніж є насправді, — ділимо на всі перегляди з пошуку.
   */
  it("частка запиту — від усього пошуку, а не від верхівки списку", () => {
    const traffic = AnalyticsSlices.trafficOf({
      sources: [{ key: "YT_SEARCH", views: 100, minutes: 10 }],
      search: [{ key: "remotion", views: 20, minutes: 2 }],
    })!;
    expect(traffic.search[0]!.share).toBe(0.2);
    expect(traffic.search[0]!.url).toContain("search_query=remotion");
  });

  it("нічого не забрано — нічого й не показано", () => {
    expect(AnalyticsSlices.trafficOf({})).toBeNull();
    expect(AnalyticsSlices.audienceOf({})).toBeNull();
  });

  it("вік — шкалою від молодших, стать — за часткою", () => {
    const audience = AnalyticsSlices.audienceOf({
      demographics: [
        { age: "age35-44", gender: "male", share: 0.2 },
        { age: "age18-24", gender: "male", share: 0.5 },
        { age: "age18-24", gender: "female", share: 0.3 },
      ],
    })!;
    expect(audience.ages.map((a) => a.label)).toEqual(["18–24", "35–44"]);
    expect(audience.ages[0]!.share).toBeCloseTo(0.8);
    expect(audience.genders.map((g) => g.key)).toEqual(["male", "female"]);
  });
});
