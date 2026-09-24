import { describe, expect, it } from "vitest";
import { parseChapters } from "./chapters";
import { classify, describe as say } from "./failure";
import { ageLabel, countryLabel, trafficLabel } from "./labels";
import { parseReachCsv, reportDay } from "./reach";
import { audienceOf, sharesOf, trafficOf } from "./slices";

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
    expect(parseChapters(description, 4000)).toEqual([
      { at: 0, title: "Вступ" },
      { at: 72, title: "Проблема" },
      { at: 185, title: "Рішення" },
      { at: 3723, title: "Післямова" },
    ]);
  });

  it("відкидає мітки назад і за кінець відео", () => {
    const description = "0:00 A\n2:00 B\n1:00 назад\n9:00 за кінцем";
    expect(parseChapters(description, 300)).toEqual([
      { at: 0, title: "A" },
      { at: 120, title: "B" },
    ]);
  });

  it("одна мітка — не розділи", () => {
    expect(parseChapters("дивіться з 2:30", 600)).toEqual([]);
    expect(parseChapters("2:30 одна", 600)).toEqual([]);
    expect(parseChapters(null, 600)).toEqual([]);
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
    const rows = parseReachCsv(csv);
    const v2 = rows.find((r) => r.videoId === "v2")!;
    expect(v2).toEqual({ day: "2026-03-14", videoId: "v2", impressions: 200, ctr: 0.1 });
  });

  it("зводить рядки того самого відео через кліки", () => {
    const v1 = parseReachCsv(csv).find((r) => r.videoId === "v1")!;
    expect(v1.impressions).toBe(2000);
    expect(v1.ctr).toBeCloseTo((50 + 30) / 2000);
  });

  it("CTR у відсотках не перетворюється на 450 %", () => {
    const [row] = parseReachCsv("date,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr\n20260314,v1,100,4.5");
    expect(row!.ctr).toBeCloseTo(0.045);
  });

  it("порожній звіт — порожньо, без колонок — відмова", () => {
    expect(parseReachCsv("")).toEqual([]);
    expect(parseReachCsv("date,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr\n")).toEqual([]);
    expect(() => parseReachCsv("date,views\n20260314,5")).toThrow(/колонок/);
  });

  /* Звіт покриває тихоокеанську добу; початок приходить в UTC — і влітку, і взимку. */
  it("доба звіту — за його початком, і влітку, і взимку", () => {
    expect(reportDay("2026-07-20T07:00:00Z")).toBe("2026-07-20");
    expect(reportDay("2026-01-20T08:00:00Z")).toBe("2026-01-20");
  });
});

describe("причина відмови Google", () => {
  it("вимкнений API впізнається і за кодом, і за текстом", () => {
    expect(classify(403, "accessNotConfigured", "")).toBe("api");
    expect(classify(403, "SERVICE_DISABLED", "")).toBe("api");
    expect(
      classify(403, null, "YouTube Analytics API has not been used in project 123 before or it is disabled."),
    ).toBe("api");
  });

  it("згода без аналітики — перепідключення, а не API", () => {
    expect(classify(403, "insufficientPermissions", "")).toBe("consent");
    expect(classify(403, null, "Request had insufficient authentication scopes.")).toBe("consent");
  });

  it("квота, частота, згода, відсутність — кожне своє", () => {
    expect(classify(403, "quotaExceeded", "")).toBe("quota");
    expect(classify(429, null, "")).toBe("rate");
    expect(classify(401, null, "")).toBe("auth");
    expect(classify(404, null, "")).toBe("missing");
    expect(classify(500, null, "boom")).toBe("other");
  });

  it("словами — з назвою сервісу", () => {
    expect(say("api", "YouTube Reporting API", "")).toContain("YouTube Reporting API");
    expect(say("consent", "x", "")).toContain("перепідключіть");
  });
});

describe("розклади", () => {
  it("назви людською мовою; невідомий код лишається кодом", () => {
    expect(trafficLabel("YT_SEARCH")).toBe("Пошук YouTube");
    expect(trafficLabel("SOMETHING_NEW")).toBe("SOMETHING_NEW");
    expect(ageLabel("age25-34")).toBe("25–34");
    expect(ageLabel("age65-")).toBe("65+");
    expect(countryLabel("UA")).toBe("Україна");
    expect(countryLabel("ZZ")).toBe("Невідомо");
  });

  it("частки від більшого, сума — одиниця", () => {
    const shares = sharesOf(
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
    const traffic = trafficOf({
      sources: [{ key: "YT_SEARCH", views: 100, minutes: 10 }],
      search: [{ key: "remotion", views: 20, minutes: 2 }],
    })!;
    expect(traffic.search[0]!.share).toBe(0.2);
    expect(traffic.search[0]!.url).toContain("search_query=remotion");
  });

  it("нічого не забрано — нічого й не показано", () => {
    expect(trafficOf({})).toBeNull();
    expect(audienceOf({})).toBeNull();
  });

  it("вік — шкалою від молодших, стать — за часткою", () => {
    const audience = audienceOf({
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
