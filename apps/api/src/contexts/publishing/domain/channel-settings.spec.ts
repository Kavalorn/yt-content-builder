import { describe, expect, it } from "vitest";
import { ChannelSettingsRules } from "./channel-settings";

const WEEK = ["14:00", "14:00", "14:00", "12:00", "12:00", "09:00", "09:00"];

describe("години виходу", () => {
  it("беруть сім значень «ГГ:ХХ»", () => {
    expect(ChannelSettingsRules.check({ publishTimes: WEEK })).toEqual({ ok: true, value: { publishTimes: WEEK } });
  });

  it("не беруть неповний тиждень чи годину поза добою", () => {
    expect(ChannelSettingsRules.check({ publishTimes: WEEK.slice(1) }).ok).toBe(false);
    expect(ChannelSettingsRules.check({ publishTimes: [...WEEK.slice(1), "24:00"] }).ok).toBe(false);
    expect(ChannelSettingsRules.check({ publishTimes: [...WEEK.slice(1), "9:00"] }).ok).toBe(false);
  });

  it("зіпсований запис читається як відсутній", () => {
    expect(ChannelSettingsRules.readTimes(JSON.stringify(WEEK))).toEqual(WEEK);
    expect(ChannelSettingsRules.readTimes(null)).toBeNull();
    expect(ChannelSettingsRules.readTimes("{")).toBeNull();
    expect(ChannelSettingsRules.readTimes(JSON.stringify(["12:00"]))).toBeNull();
  });
});

describe("монетизація", () => {
  it("лише так чи ні — рядок «false» не стає ввімкненою", () => {
    expect(ChannelSettingsRules.check({ monetize: true })).toEqual({ ok: true, value: { monetize: true } });
    expect(ChannelSettingsRules.check({ monetize: false })).toEqual({ ok: true, value: { monetize: false } });
    expect(ChannelSettingsRules.check({ monetize: "false" }).ok).toBe(false);
  });
});
