import { describe, expect, it } from "vitest";
import { SubscriptionEnd, SubscriptionUsage } from "./subscription-usage";

// Подія — з живого виклику Claude Code 2.1.280 за 2026-09-28.
const event = {
  status: "allowed",
  resetsAt: 1790606400,
  rateLimitType: "five_hour",
  overageStatus: "rejected",
  isUsingOverage: false,
  unifiedWindows: {
    five_hour: { utilization: 0.33, resetsAt: 1790606400 },
    seven_day: { utilization: 0.04, resetsAt: 1791187200 },
  },
};

describe("SubscriptionUsage", () => {
  it("вікна з події: частка й час скидання в мілісекундах", () => {
    expect(SubscriptionUsage.merge(null, event, 1000)).toEqual({
      status: "allowed",
      fiveHour: { utilization: 0.33, resetsAt: 1790606400_000 },
      sevenDay: { utilization: 0.04, resetsAt: 1791187200_000 },
      observedAt: 1000,
    });
  });

  it("подія без одного з вікон не стирає його зі старого знімка", () => {
    const prev = SubscriptionUsage.merge(null, event, 1000);
    const next = SubscriptionUsage.merge(
      prev,
      { status: "allowed_warning", unifiedWindows: { five_hour: { utilization: 0.9, resetsAt: 1790606400 } } },
      2000,
    );
    expect(next?.fiveHour?.utilization).toBe(0.9);
    expect(next?.sevenDay).toEqual(prev?.sevenDay);
    expect(next?.status).toBe("allowed_warning");
  });

  it("сміття замість події — знімок як був", () => {
    const prev = SubscriptionUsage.merge(null, event, 1000);
    expect(SubscriptionUsage.merge(prev, null, 2000)).toBe(prev);
    expect(SubscriptionUsage.merge(prev, { unifiedWindows: { five_hour: { utilization: "x" } } }, 2000)).toBe(prev);
  });

  it("вікно, чий час минув, уже скинулось", () => {
    const window = { utilization: 0.8, resetsAt: 5000 };
    expect(SubscriptionUsage.current(window, 4000)).toEqual({ ...window, reset: false });
    expect(SubscriptionUsage.current(window, 6000)).toEqual({ utilization: 0, resetsAt: 5000, reset: true });
  });

  it("знімок переживає запис і читання", () => {
    const snapshot = SubscriptionUsage.merge(null, event, 1000)!;
    expect(SubscriptionUsage.parse(SubscriptionUsage.serialize(snapshot))).toEqual(snapshot);
    expect(SubscriptionUsage.parse("не json")).toBeNull();
  });
});

describe("SubscriptionEnd", () => {
  it("лише справжня дата РРРР-ММ-ДД", () => {
    expect(SubscriptionEnd.parse("2026-10-24")).toBe("2026-10-24");
    expect(SubscriptionEnd.parse("2026-02-30")).toBeNull();
    expect(SubscriptionEnd.parse("24.10.2026")).toBeNull();
    expect(SubscriptionEnd.parse(null)).toBeNull();
  });
});
