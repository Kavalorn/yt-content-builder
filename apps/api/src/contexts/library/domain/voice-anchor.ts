/**
 * Голос локальної озвучки — тека `<дані озвучки>/output/voices/<ім'я>` з
 * `anchor.wav` і `anchor.json`. Модель бере із запису звучання, манеру й темп, а
 * текст запису мусить збігатися з ним слово в слово: інакше ICL псується.
 */

/** Ім'я стає текою на диску й ключем задачі. */
const NAME = /^[\p{L}\p{N}_][\p{L}\p{N}_.-]*$/u;
export const VOICE_NAME_MAX = 40;

/**
 * Межі запису, секунди. Коротший нічого не передає, довший з'їдає бюджет
 * моделі. `good` — заміри `qwen3tts.anchor.GOOD_SEC`: поза ним ICL помітно гірший.
 */
export const ANCHOR_SEC = { min: 3, max: 120, good: [6, 18] as const };

/**
 * Темп, символів за секунду, у якому текст ще схожий на цей запис. Наявні голоси
 * дають 10–17; за межами цього діапазону текст не від цього запису — а з ним і
 * QC, що міряє тривалість чанків темпом еталона, сипав би хибні `too_short`.
 */
export const ANCHOR_CPS = { min: 5, max: 30 };

/** Найдовший текст запису — з запасом на дві хвилини мовлення. */
export const ANCHOR_TEXT_MAX = 3000;

export class VoiceAnchorRules {
  /** `null` — ім'я годиться; інакше — що з ним не так. */
  static nameProblem(name: string): string | null {
    if (!name) return "не вказано ім'я голосу";
    if (name.length > VOICE_NAME_MAX) return `ім'я довше за ${VOICE_NAME_MAX} символів`;
    if (!NAME.test(name)) return "ім'я — лише літери, цифри, «_», «-» і «.»";
    return null;
  }

  static isName(name: string): boolean {
    return VoiceAnchorRules.nameProblem(name) === null;
  }

  /** Тривалість запису й довжина його тексту разом: `null` — запис годиться. */
  static recordingProblem(durationSec: number, text: string): string | null {
    if (durationSec < ANCHOR_SEC.min) return `запис коротший за ${ANCHOR_SEC.min} с`;
    if (durationSec > ANCHOR_SEC.max) return `запис довший за ${ANCHOR_SEC.max} с — обріжте його`;
    return VoiceAnchorRules.textProblem(durationSec, text);
  }

  /**
   * Текст до запису такої тривалості — і для нового голосу, і для виправленого.
   * Без тривалості (голос без `anchor.json`) темп звірити нема з чим.
   */
  static textProblem(durationSec: number | null, text: string): string | null {
    if (!text) return "немає тексту запису";
    if (text.length > ANCHOR_TEXT_MAX) return `текст довший за ${ANCHOR_TEXT_MAX} символів`;
    if (durationSec === null) return null;
    const cps = text.length / durationSec;
    if (cps < ANCHOR_CPS.min || cps > ANCHOR_CPS.max) {
      return `текст не схожий на цей запис: ${cps.toFixed(1)} симв./с`;
    }
    return null;
  }

  /** Поза перевіреним діапазоном — голос працює, але гірше. */
  static isGoodLength(durationSec: number): boolean {
    return durationSec >= ANCHOR_SEC.good[0] && durationSec <= ANCHOR_SEC.good[1];
  }
}
