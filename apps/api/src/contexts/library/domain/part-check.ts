import { SpeechSignal } from "./speech-signal";

/**
 * Перевірка частини озвучки — пороги ті самі, що в `qwen3tts/config.py` для
 * чанків локальної моделі, і так само записані зауваження: `too_short(0.62)`,
 * `silence(3.1s)`. Схожості з еталоном (`voice_drift`) тут немає: її міряє
 * енкодер мовця самої Qwen3-TTS, а заради неї вантажити модель на відеокарту
 * не варто. Голос, що поїхав, ловить висота тону — проти медіани всіх частин
 * запису, а не проти еталона. Заміряно на Fish Audio S2.1 Free голосом
 * Julia_teacher: еталон 163 Гц, цілі дублі — 132 і 145 Гц, дві частини одного
 * запису — 123 і 174 Гц (pyin). Проти еталона позначку мала б кожна частина;
 * склейці ж важливо одне — щоб частини звучали однією людиною.
 */
export const PART_CHECK = {
  /** Фактична тривалість проти очікуваної за темпом. */
  ratio: { min: 0.55, max: 1.9 },
  /**
   * Довга частина усереднює похибку темпу — межі вужчі. Але лише коли темп
   * заміряний на своїх же частинах: темп із попередніх записів буває іншим на
   * 20%, і вузький поріг зрізав би нормальну першу частину.
   */
  long: { sec: 60, min: 0.85, max: 1.1 },
  /** Довша пауза всередині — модель зависла. */
  maxSilenceSec: 2.5,
  clipRatio: 0.001,
  /** Півтора півтона від решти — на слух уже інша людина. */
  maxPitchSt: 1.5,
  /** На скільки тривалість може розійтися з очікуваною, перш ніж частину переробити. */
  ratioTolerance: 0.25,
} as const;

/**
 * Що чути у фіналі настільки, що частину варто записати ще раз. Тон сюди не
 * входить: поріг спрацьовує й на нормальному звуку, а кожна переробка — це ще
 * один запит (у платної моделі — ще й гроші).
 */
const HARD = new Set(["silence", "clipping"]);

export type PartCheckInput = {
  chars: number;
  /** Секунд на знак: з готових частин прогону, а до них — з попередніх записів. */
  secPerChar: number;
  /** Чи темп уже заміряний на частинах цього прогону. */
  calibrated: boolean;
};

export type PartCheckResult = {
  duration: number;
  expected: number;
  ratio: number;
  silence: number;
  clip: number;
  f0: number;
  problems: string[];
};

const round = (v: number, digits: number) => Number(v.toFixed(digits));

export class PartCheck {
  /** `x` — уже без тиші по краях: інакше тривалість брехала б. */
  static run(x: Float32Array, sr: number, input: PartCheckInput): PartCheckResult {
    const duration = SpeechSignal.duration(x, sr);
    const expected = input.chars * input.secPerChar;
    const ratio = expected > 0 ? duration / expected : 0;
    const silence = SpeechSignal.longestInnerSilence(x, sr);
    const clip = SpeechSignal.clipRatio(x);
    const f0 = SpeechSignal.medianF0(x, sr);

    const narrow = expected >= PART_CHECK.long.sec && input.calibrated;
    const lo = narrow ? PART_CHECK.long.min : PART_CHECK.ratio.min;
    const hi = narrow ? PART_CHECK.long.max : PART_CHECK.ratio.max;

    const problems: string[] = [];
    // Закоротка — найчастіше пропущений шматок тексту, задовга — зациклення.
    if (ratio < lo) problems.push(`too_short(${ratio.toFixed(2)})`);
    if (ratio > hi) problems.push(`too_long(${ratio.toFixed(2)})`);
    if (silence > PART_CHECK.maxSilenceSec) problems.push(`silence(${silence.toFixed(1)}s)`);
    if (clip > PART_CHECK.clipRatio) problems.push(`clipping(${clip.toFixed(4)})`);

    return {
      duration: round(duration, 3),
      expected: round(expected, 2),
      ratio: round(ratio, 3),
      silence: round(silence, 2),
      clip: round(clip, 5),
      f0: round(f0, 1),
      problems,
    };
  }

  /** Тон частини проти тону всього запису; `null` — у межах. */
  static pitch(f0: number, ref: number): string | null {
    const st = SpeechSignal.semitones(f0, ref);
    return Math.abs(st) > PART_CHECK.maxPitchSt ? `pitch(${st > 0 ? "+" : ""}${st.toFixed(1)}st)` : null;
  }

  /** Тон запису — медіана частин, де він визначився. */
  static medianF0(f0s: readonly number[]): number | null {
    const voiced = f0s.filter((f) => f > 0).sort((a, b) => a - b);
    if (!voiced.length) return null;
    const mid = voiced.length >> 1;
    return voiced.length % 2 ? voiced[mid]! : (voiced[mid - 1]! + voiced[mid]!) / 2;
  }

  /** Зауваження, через які частину записують ще раз; решта — лише позначка. */
  static hard(problems: readonly string[]): string[] {
    return problems.filter((p) => {
      const [, kind = "", value] = /^(\w+)(?:\(([-+\d.]+)[a-z]*\))?$/.exec(p) ?? [];
      if (HARD.has(kind)) return true;
      if (kind !== "too_short" && kind !== "too_long") return false;
      const ratio = Number(value);
      return !Number.isFinite(ratio) || Math.abs(ratio - 1) > PART_CHECK.ratioTolerance;
    });
  }
}
