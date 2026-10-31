import { describe, expect, it } from "vitest";
import {
  balanceEq,
  EQ_TARGET,
  MASTERING_DEFAULTS,
  masteringChain,
  masteringGain,
  masteringKey,
  masteringSettings,
} from "./mastering";

describe("masteringSettings", () => {
  it("порожньо — типові", () => {
    expect(masteringSettings()).toEqual(MASTERING_DEFAULTS);
  });

  it("поза межами — до межі, сміття — типове", () => {
    const s = masteringSettings({ highpass: 999, eq: [20, -20, "x"], density: 7, lufs: -40 });
    expect(s.highpass).toBe(150);
    expect(s.eq.slice(0, 3)).toEqual([8, -8, 0]);
    expect(s.eq).toHaveLength(8);
    expect(s.density).toBe(MASTERING_DEFAULTS.density);
    expect(s.lufs).toBe(-20);
  });

  it("вирівнювання фраз — лише справжнє так/ні, інакше типове (так)", () => {
    expect(masteringSettings({ level: false }).level).toBe(false);
    expect(masteringSettings({ level: "ні" }).level).toBe(true);
    expect(masteringSettings({}).level).toBe(true);
  });

  it("старі повзунки — на найближчі смуги еквалайзера", () => {
    const s = masteringSettings({ highpass: 70, warmth: 1, mud: -2, presence: 2, air: 1.5, density: 1 } as never);
    expect(s.eq).toEqual([1, -1, -1, 0, 0, 1, 1, 1.5]);
  });
});

describe("masteringKey", () => {
  it("той самий набір — той самий ключ, інший — інший", () => {
    const a = masteringSettings({ eq: [0, 0, -2, 0, 0, 2, 2, 1] });
    expect(masteringKey(a)).toBe(masteringKey({ ...a }));
    expect(masteringKey(a)).not.toBe(masteringKey({ ...a, eq: [0, 0, -2, 0, 0, 3, 2, 1] }));
  });
});

describe("masteringChain", () => {
  it("вимкнені ланки не потрапляють у ланцюжок", () => {
    const off = masteringSettings({ highpass: 0, gate: 0, lowpass: 20000, eq: [0, 0, 0, 0, 0, 0, 0, 0], density: 0, deess: 0 });
    expect(masteringChain(off)).toBe("anull");
  });

  it("підрізання — до компресора, підсилення — після, де-есер — у кінці", () => {
    const chain = masteringChain(MASTERING_DEFAULTS);
    const at = (name: string) => chain.indexOf(name);
    expect(at("highpass")).toBeLessThan(at("equalizer=f=400"));
    expect(at("equalizer=f=400")).toBeLessThan(at("acompressor"));
    expect(at("acompressor")).toBeLessThan(at("equalizer=f=3200"));
    expect(at("highshelf")).toBeLessThan(at("deesser"));
  });
});

describe("balanceEq", () => {
  it("спектр як у LTASS — еквалайзер рівний, хоч би яка гучність", () => {
    expect(balanceEq(EQ_TARGET.map((v) => v - 30))).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it("темний звук: низ і середина зрізаються, верх піднімається — у межах", () => {
    const dark = EQ_TARGET.map((v, i) => v + [5, 3, 4, 3, 0, -3, -6, -15][i]!);
    const eq = balanceEq(dark);
    expect(eq[0]).toBeLessThan(0);
    expect(eq[2]).toBeLessThan(0);
    expect(eq[6]).toBeGreaterThan(0);
    expect(eq[7]).toBeLessThanOrEqual(4);
    expect(Math.max(...eq.map(Math.abs))).toBeLessThanOrEqual(6);
  });
});

describe("тиша між фразами й зріз верху", () => {
  it("експандер — до компресора, зріз верху — у самому кінці", () => {
    const chain = masteringChain(masteringSettings({ gate: 12, lowpass: 16000 }));
    expect(chain.indexOf("agate")).toBeLessThan(chain.indexOf("acompressor"));
    expect(chain.endsWith("lowpass=f=16000:poles=2")).toBe(true);
  });
});

describe("masteringGain", () => {
  it("до цілі, якщо лімітеру вистачає 2 дБ", () => {
    // −22 LUFS і пік −12: до −14 треба +8, пік стане −4 — лімітер не потрібен
    expect(masteringGain(-14, -22, -12)).toBe(8);
  });

  it("гострі піки — тихіше за ціль, але лімітер ріже не більше 2 дБ", () => {
    // заміряний випадок: до −14 треба +11,7, пік −7,3 → лише +8,3
    expect(masteringGain(-14, -25.7, -7.3)).toBeCloseTo(8.3);
  });
});
