import { describe, expect, it } from "vitest";
import { PartCheck } from "./part-check";
import { LOUDNESS, SpeechSignal } from "./speech-signal";

const SR = 44_100;

const tone = (sec: number, hz: number, amp: number) =>
  Float32Array.from({ length: Math.round(sec * SR) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / SR));

/** Голосоподібний сигнал: основний тон і гармоніки, що слабшають. */
const voiced = (sec: number, f0: number) =>
  Float32Array.from({ length: Math.round(sec * SR) }, (_, i) => {
    let v = 0;
    for (let h = 1; h <= 6; h++) v += Math.sin((2 * Math.PI * f0 * h * i) / SR) / h;
    return 0.1 * v;
  });

const silence = (sec: number) => new Float32Array(Math.round(sec * SR));

const join = (...parts: Float32Array[]) => {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

describe("SpeechSignal", () => {
  it("синус 997 Гц на -20 dBFS — це -23 LUFS, як у BS.1770", () => {
    expect(SpeechSignal.lufs(tone(5, 997, 0.1), SR)).toBeCloseTo(-23.01, 1);
    expect(SpeechSignal.lufs(silence(5), SR)).toBe(-Infinity);
  });

  it("тиша не занижує гучність — її відсікає гейт", () => {
    const loud = SpeechSignal.lufs(tone(4, 997, 0.1), SR);
    expect(SpeechSignal.lufs(join(tone(4, 997, 0.1), silence(4)), SR)).toBeCloseTo(loud, 0);
  });

  it("обрізає тишу по краях, лишаючи запас", () => {
    const x = join(silence(1), tone(2, 300, 0.2), silence(1.5));
    const trimmed = SpeechSignal.trim(x, SR);
    expect(trimmed.length / SR).toBeGreaterThan(2);
    expect(trimmed.length / SR).toBeLessThan(2.2);
  });

  it("знаходить найдовшу паузу всередині", () => {
    const x = join(tone(1, 300, 0.2), silence(0.5), tone(1, 300, 0.2), silence(3), tone(1, 300, 0.2));
    expect(SpeechSignal.longestInnerSilence(x, SR)).toBeCloseTo(3, 1);
  });

  it("тон голосу — з точністю до герца", () => {
    expect(Math.abs(SpeechSignal.medianF0(voiced(3, 140), SR) - 140)).toBeLessThan(1);
    expect(Math.abs(SpeechSignal.medianF0(voiced(3, 220), SR) - 220)).toBeLessThan(1);
    expect(SpeechSignal.semitones(220, 110)).toBeCloseTo(12, 6);
  });

  it("нормалізація й краї стику: -23 LUFS, довжина та сама", () => {
    const x = voiced(6, 150);
    const normal = SpeechSignal.normalize(x, SR);
    expect(SpeechSignal.lufs(normal, SR)).toBeCloseTo(LOUDNESS.target, 1);

    const shaped = SpeechSignal.shapeEdges(x, SR, { head: true, tail: true });
    expect(shaped.length).toBe(x.length);
    expect(SpeechSignal.lufs(shaped, SR)).toBeCloseTo(LOUDNESS.target, 1);
    // Хвіст тихіший за голову — як на межі речення.
    const edge = Math.round(0.5 * SR);
    const head = SpeechSignal.lufs(shaped.subarray(0, edge), SR);
    const tail = SpeechSignal.lufs(shaped.subarray(shaped.length - edge), SR);
    expect(head - tail).toBeGreaterThan(6);
  });

  it("кліпінг рахується частками відліків на межі", () => {
    expect(SpeechSignal.clipRatio(Float32Array.from([1, -1, 0.5, 0]))).toBe(0.5);
  });
});

describe("PartCheck", () => {
  it("тривалість проти очікуваної: закоротка й задовга позначаються", () => {
    const x = voiced(10, 150);
    expect(PartCheck.run(x, SR, { chars: 100, secPerChar: 0.1, calibrated: false }).problems).toEqual([]);
    expect(PartCheck.run(x, SR, { chars: 300, secPerChar: 0.1, calibrated: false }).problems).toEqual([
      "too_short(0.33)",
    ]);
    expect(PartCheck.run(x, SR, { chars: 40, secPerChar: 0.1, calibrated: false }).problems).toEqual([
      "too_long(2.50)",
    ]);
  });

  it("довга частина з заміряним темпом — вузькі межі", () => {
    const x = voiced(70, 150);
    const input = { chars: 850, secPerChar: 0.1 };
    expect(PartCheck.run(x, SR, { ...input, calibrated: false }).problems).toEqual([]);
    expect(PartCheck.run(x, SR, { ...input, calibrated: true }).problems).toEqual(["too_short(0.82)"]);
  });

  it("переробляють тишу, кліпінг і грубу розбіжність тривалості; тон і дрібне — лише позначка", () => {
    expect(
      PartCheck.hard(["silence(3.1s)", "clipping(0.0021)", "too_long(1.31)", "too_short(0.80)", "pitch(+1.8st)"]),
    ).toEqual(["silence(3.1s)", "clipping(0.0021)", "too_long(1.31)"]);
  });

  it("тон частини — проти медіани всього запису", () => {
    expect(PartCheck.medianF0([0, 150, 152, 300])).toBe(152);
    expect(PartCheck.pitch(165, 150)).toBe("pitch(+1.7st)");
    expect(PartCheck.pitch(152, 150)).toBeNull();
  });
});
