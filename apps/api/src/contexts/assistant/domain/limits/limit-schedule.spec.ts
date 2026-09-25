import { describe, expect, it } from "vitest";
import { LimitResetTime } from "./limit-reset-time";
import { LimitSchedule } from "./limit-schedule";

const NOW = new Date("2026-03-15T12:00:00").getTime();
const MINUTE = 60_000;

describe("коли ліміт відпустить", () => {
  it("мітка часу після труби — секунди епохи", () => {
    const at = Math.floor((NOW + 90 * MINUTE) / 1000);
    expect(LimitResetTime.parse(`usage limit reached|${at}`, NOW)).toBe(at * 1000);
  });

  it("година з am/pm, що вже минула, — це завтра", () => {
    const tomorrow = new Date(NOW);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    expect(LimitResetTime.parse("limit reached · resets 9am", NOW)).toBe(tomorrow.getTime());
  });

  it("«try again in 45 minutes»", () => {
    expect(LimitResetTime.parse("try again in 45 minutes", NOW)).toBe(NOW + 45 * MINUTE);
  });

  it("нічого не розпізнано — `null`, і це нормально", () => {
    expect(LimitResetTime.parse("rate limit exceeded", NOW)).toBeNull();
  });
});

describe("розклад спроб після ліміту", () => {
  it("година з помилки плюс запас на чужий годинник", () => {
    const next = LimitSchedule.next({}, "try again in 30 minutes", NOW);
    expect(next).toMatchObject({ limitedAt: NOW, limitTries: 1, limitRetryAt: NOW + 31 * MINUTE });
  });

  it("без години — драбинка пауз, що росте зі спробами й упирається в стелю", () => {
    const retryAfter = (tries: number) => LimitSchedule.next({ limitTries: tries }, "rate limit", NOW).limitRetryAt - NOW;
    expect([0, 1, 2, 3, 7].map(retryAfter)).toEqual([15, 30, 60, 120, 120].map((m) => m * MINUTE));
  });

  it("після восьми спроб задача далі сама не йде", () => {
    expect(LimitSchedule.isExhausted(8)).toBe(false);
    expect(LimitSchedule.isExhausted(9)).toBe(true);
  });
});
