import { EQ_BANDS, MASTERING_DEFAULTS, MASTERING_LIMITS, type MasteringSettings } from "@ycb/contracts";
import { createHash } from "node:crypto";

/**
 * Мастеринг голосу — ланцюжок фільтрів ffmpeg після вирівнювання гучності.
 *
 * Порядок класичний для голосу: зріз низу; підрізання еквалайзера — до
 * компресора (він не має реагувати на те, що ми й так приберемо); компресор;
 * підсилення еквалайзера — після (щоб компресор не стискав щойно підняте); і
 * вже після підйому верху де-есер, щоб підйом не загострив «с» і «ш». Гучність
 * і лімітер — окремим другим проходом (`masteringLimit`): спершу треба
 * виміряти, скільки вийшло після ланцюжка.
 *
 * Компресор міряє RMS із атакою 10 мс і відпуском 120 мс: стискає гучні склади,
 * а не тягне тихі краї фраз угору — тому початки й затухання лишаються свої
 * (на вході вже вирівняний звук ≈ −16 LUFS, від нього й пороги).
 */

export { MASTERING_DEFAULTS };

/**
 * Рівень, на який розраховано ланцюжок: стільки дає вирівнювання гучності
 * (`leveling.py`, TARGET_LUFS). Без нього вхід зводиться сюди статично.
 */
export const MASTERING_INPUT_LUFS = -16;

/** Щільність → компресор: поріг (дБFS RMS) і ступінь. */
const DENSITY: Record<1 | 2 | 3, { thresholdDb: number; ratio: number }> = {
  1: { thresholdDb: -20, ratio: 2 },
  2: { thresholdDb: -22, ratio: 3 },
  3: { thresholdDb: -24, ratio: 4 },
};

const clamp = (value: unknown, [lo, hi]: readonly [number, number], fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n * 100) / 100)) : fallback;
};

const half = (n: number) => Math.round(n * 2) / 2;

/**
 * Еквалайзер із налаштувань до нього: чотири повзунки «тепло» (полиця 150 Гц),
 * «бубніння» (300 Гц), «присутність» (4 кГц) і «повітря» (полиця 10 кГц) —
 * на найближчі смуги, щоб уже налаштоване звучало так само.
 */
function legacyEq(old: Record<string, unknown>): number[] | null {
  if (!["warmth", "mud", "presence", "air"].some((k) => k in old)) return null;
  const n = (k: string) => (Number.isFinite(Number(old[k])) ? Number(old[k]) : 0);
  return [n("warmth"), n("mud") / 2, n("mud") / 2, 0, 0, n("presence") / 2, n("presence") / 2, n("air")].map(half);
}

/** Налаштування з того, що прийшло зі сторінки чи з файлу: поза межами — до межі, сміття — типове. */
export function masteringSettings(input: Partial<Record<keyof MasteringSettings, unknown>> = {}): MasteringSettings {
  const d = MASTERING_DEFAULTS;
  const density = Number(input.density);
  const raw = Array.isArray(input.eq) ? input.eq : legacyEq(input as Record<string, unknown>);
  const eq = EQ_BANDS.map((_, i) => clamp(raw?.[i], MASTERING_LIMITS.eq, raw ? 0 : d.eq[i]!));
  return {
    level: typeof input.level === "boolean" ? input.level : d.level,
    highpass: clamp(input.highpass, MASTERING_LIMITS.highpass, d.highpass),
    gate: clamp(input.gate, MASTERING_LIMITS.gate, d.gate),
    lowpass: clamp(input.lowpass, MASTERING_LIMITS.lowpass, d.lowpass),
    eq,
    density: density === 0 || density === 1 || density === 2 || density === 3 ? density : d.density,
    deess: clamp(input.deess, MASTERING_LIMITS.deess, d.deess),
    lufs: clamp(input.lufs, MASTERING_LIMITS.lufs, d.lufs),
  };
}

/** Відбиток налаштувань: однакові налаштування — однаковий звук. */
export function masteringKey(s: MasteringSettings): string {
  const stable = JSON.stringify(Object.keys(s).sort().map((k) => [k, s[k as keyof MasteringSettings]]));
  return createHash("sha1").update(stable).digest("hex").slice(0, 10);
}

/** Одна смуга еквалайзера фільтром ffmpeg: крайні — полиці, решта — дзвін шириною в октаву. */
function band(i: number, gain: number): string {
  if (i === 0) return `lowshelf=f=120:g=${gain}`;
  if (i === EQ_BANDS.length - 1) return `highshelf=f=10000:g=${gain}`;
  return `equalizer=f=${EQ_BANDS[i]}:t=o:w=1:g=${gain}`;
}

/** Ланцюжок ffmpeg без гучності й лімітера; вимкнені ланки не потрапляють у нього зовсім. */
export function masteringChain(s: MasteringSettings): string {
  const f: string[] = [];
  if (s.highpass > 0) f.push(`highpass=f=${s.highpass}:poles=2`);
  // Експандер — до компресора й підйомів: тиха частина має глушитись до того, як її підтягнуть.
  // Поріг −42 дБFS при голосі ≈ −18 (вхід ланцюжка зведено до −16 LUFS); відпуск 150 мс —
  // затухання фрази встигає дозвучати, а не обривається.
  if (s.gate) f.push(`agate=threshold=0.0079:ratio=3:range=${(10 ** (-s.gate / 20)).toFixed(4)}:attack=5:release=150:knee=4:detection=rms`);
  s.eq.forEach((g, i) => g < 0 && f.push(band(i, g)));
  if (s.density) {
    const { thresholdDb, ratio } = DENSITY[s.density];
    const threshold = (10 ** (thresholdDb / 20)).toFixed(4);
    f.push(`acompressor=threshold=${threshold}:ratio=${ratio}:attack=10:release=120:knee=4:detection=rms:makeup=1`);
  }
  s.eq.forEach((g, i) => g > 0 && f.push(band(i, g)));
  if (s.deess) f.push(`deesser=i=${s.deess}:m=0.5:f=0.5:s=o`);
  // Наприкінці: усе вище — шипіння, яке UniPASE домальовує й у паузах.
  if (s.lowpass < MASTERING_LIMITS.lowpass[1]) f.push(`lowpass=f=${s.lowpass}:poles=2`);
  return f.length ? f.join(",") : "anull";
}

/** Найбільше, що лімітер має право зрізати з піка, дБ. */
export const MASTER_LIMIT_MAX_DB = 2;

/**
 * Підсилення до цілі — але так, щоб лімітер зрізав не більше
 * `MASTER_LIMIT_MAX_DB`. Без цієї межі −14 LUFS на голосі з гострими піками
 * давалось лімітером до 5,4 дБ на 22% кадрів мовлення — голос звучав
 * перевантажено (заміряно 2026-10-29). Тепер такий запис вийде тихішим за
 * ціль: −17,4 замість −14. YouTube тихе не підсилює, але й не спотворює.
 */
export function masteringGain(targetLufs: number, lufs: number, peakDb: number): number {
  return Math.min(targetLufs - lufs, -1 + MASTER_LIMIT_MAX_DB - peakDb);
}

/**
 * Другий прохід: підсилення до цілі й лімітер на −1 дБFS. `level=false` —
 * без цього `alimiter` сам «вирівнює» вихід і зводить нанівець виміряне.
 */
export function masteringLimit(gainDb: number): string {
  return `volume=${gainDb.toFixed(2)}dB,alimiter=limit=0.891:attack=5:release=60:level=false`;
}

// ── баланс ─────────────────────────────────────────────────────────────────

/**
 * Усереднений спектр мовлення (LTASS, Byrne et al. 1994): дБ SPL на третинах
 * октави при 70 дБ загалом, чоловіче й жіноче разом. 12,5 і 16 кГц у таблиці
 * немає — продовжено спадом ~4 дБ на октаву, як вона спадає вище 4 кГц.
 */
const LTASS: Record<number, number> = {
  80: 43.5, 100: 54.4, 125: 57.7, 160: 56.8, 200: 58.2, 250: 59.8, 315: 53.5, 400: 52.3, 500: 53.6,
  630: 51.0, 800: 49.1, 1000: 46.8, 1250: 46.0, 1600: 44.9, 2000: 43.2, 2500: 42.5, 3150: 41.4,
  4000: 40.7, 5000: 39.6, 6300: 38.6, 8000: 37.6, 10000: 36.4, 12500: 35.0, 16000: 33.6,
};

/** Рівень кожної смуги `EQ_BANDS` у LTASS: сума трьох третин октави. */
export const EQ_TARGET: number[] = EQ_BANDS.map((c) => {
  const power = Object.entries(LTASS)
    .filter(([f]) => Number(f) >= c / Math.SQRT2 && Number(f) < c * Math.SQRT2)
    .reduce((sum, [, db]) => sum + 10 ** (db / 10), 0);
  return 10 * Math.log10(power);
});

/** Яку частку відхилення від LTASS виправляти: голос не мусить бути середнім. */
const BALANCE_STRENGTH = 0.7;
const BALANCE_MAX = 6;
/** Верх угору — обережно: у 24-кілогерцовій озвучці там шум, а не голос. */
const BALANCE_TOP_BOOST = 4;

/**
 * Еквалайзер, що підтягує спектр фрагмента до звичайного мовлення.
 *
 * `levels` — виміряний рівень кожної смуги (дБ, абсолютний — важить лише
 * різниця між смугами). Відхилення від LTASS рахується після зняття
 * середнього, тож загальна гучність ні на що не впливає; виправляється
 * `BALANCE_STRENGTH` відхилення, до ±6 дБ, кроком 0,5; дрібніше за 0,75 дБ — 0.
 */
export function balanceEq(levels: number[]): number[] {
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const m = mean(levels);
  const t = mean(EQ_TARGET);
  return EQ_BANDS.map((_, i) => {
    const deviation = levels[i]! - m - (EQ_TARGET[i]! - t);
    let gain = -BALANCE_STRENGTH * deviation;
    const top = i === EQ_BANDS.length - 1 ? BALANCE_TOP_BOOST : BALANCE_MAX;
    gain = Math.min(top, Math.max(-BALANCE_MAX, gain));
    return Math.abs(gain) < 0.75 ? 0 : half(gain);
  });
}
