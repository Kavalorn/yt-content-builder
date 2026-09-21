import { beforeAll, describe, expect, it } from "vitest";
import { FROZEN } from "./frozen";
import { prepareDb } from "./harness";

/**
 * Квота каналу: 10 000 одиниць на добу, публікація коштує 1600.
 *
 * Помилка тут коштує не виключення, а вечора: якщо рахунок розійдеться з
 * Google, готове відео не поїде, а панель показуватиме, що все гаразд. Тому
 * перевіряються три речі, на яких усе тримається: коли починається доба, скільки
 * лишилось і що фонові витрати не з'їдають місце під публікацію.
 */

type Quota = typeof import("../src/contexts/publishing/application/quota");

let quota: Quota;

beforeAll(async () => {
  await prepareDb();
  quota = await import("../src/contexts/publishing/application/quota");
});

describe("доба квоти", () => {
  it("рахується за тихоокеанським часом, а не за місцевим", () => {
    // 15 березня, 12:00 UTC — це ще 05:00 у Каліфорнії того ж дня.
    expect(quota.quotaDay(FROZEN.getTime())).toBe("2026-03-15");

    // 03:00 UTC 16-го — у Каліфорнії ще 15-те, вечір. Доба та сама.
    expect(quota.quotaDay(Date.UTC(2026, 2, 16, 3, 0))).toBe("2026-03-15");

    // 08:00 UTC 16-го — північ уже минула, доба нова.
    expect(quota.quotaDay(Date.UTC(2026, 2, 16, 8, 0))).toBe("2026-03-16");
  });

  it("скидання шукається по календарю, тож переходить разом із переводом годинників", () => {
    const reset = quota.nextReset(FROZEN.getTime());

    // Перша мить нової доби — і ані мілісекунди раніше.
    expect(quota.quotaDay(reset)).toBe("2026-03-16");
    expect(quota.quotaDay(reset - 1)).toBe("2026-03-15");
  });

  it("найдовша доба року теж має кінець", () => {
    // Ніч на 1 листопада 2026: годинники переводять назад, доба триває 25 годин.
    const inside = Date.UTC(2026, 9, 31, 20, 0); // 31 жовтня, 13:00 за тихоокеанським
    const reset = quota.nextReset(inside);

    expect(quota.quotaDay(reset)).toBe("2026-11-01");
    expect(reset - inside).toBeLessThan(26 * 3_600_000);
  });
});

describe("рахунок витрат", () => {
  it("порожня доба — повний ліміт і шість публікацій", () => {
    const state = quota.quotaState();

    expect(state.spent).toBe(0);
    expect(state.left).toBe(state.limit);
    expect(state.uploadCost).toBe(1600);
    expect(state.uploadsLeft).toBe(Math.floor(state.limit / 1600));
    expect(state.exhausted).toBe(false);
  });

  it("списання зменшує залишок і лишає слід з назвою відео", () => {
    quota.charge("videos.insert", { jobId: "job-1", note: "Перше відео" });
    const state = quota.quotaState();

    expect(state.spent).toBe(1600);
    expect(state.left).toBe(state.limit - 1600);
    expect(state.entries[0]).toMatchObject({
      op: "videos.insert",
      cost: 1600,
      jobId: "job-1",
      note: "Перше відео",
      label: "вивантаження відео",
    });
  });

  it("фонова робота не займає місце, відкладене під публікацію", () => {
    const left = quota.quotaState().left;

    // Стільки ще влазить понад резерв у 1600.
    expect(quota.affordable(left - 1600)).toBe(true);
    // А на одиницю більше — уже за рахунок публікації.
    expect(quota.affordable(left - 1600 + 1)).toBe(false);

    // Людині ж резерв не потрібен: вона і є та публікація.
    expect(quota.canUpload()).toBe(true);
  });

  it("відмова Google важить більше за власну арифметику", () => {
    quota.markExhausted("перевірка");
    const state = quota.quotaState();

    expect(state.exhausted).toBe(true);
    expect(state.left).toBeGreaterThan(0); // за нашим рахунком місце ще є
    expect(state.uploadsLeft).toBe(0); // але Google уже сказав «ні»
    expect(quota.canUpload()).toBe(false);
    expect(quota.affordable(1)).toBe(false);
  });
});
