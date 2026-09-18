/**
 * Підбір кегля під коробку.
 *
 * Мініатюра отримує заголовок ззовні й не знає наперед, скільки в ньому слів:
 * сьогодні «Локальний TTS пливе», завтра «Suno vs Udio vs MiniMax: The Honest
 * Audio Engineer's Breakdown». Фіксований `fontSize` у такому місці означає, що
 * половина заголовків вилізе за кадр — саме це й було видно на першому прогоні.
 *
 * Тому кегель тут не константа, а результат: перебираємо розміри від більшого
 * до меншого й беремо перший, за якого текст поміщається у відведений
 * прямокутник.
 *
 * Ширина рядка рахується двома способами одразу — вимірюванням у canvas і
 * оцінкою за середньою шириною літери, — і береться БІЛЬША з них. Причина
 * груба: canvas міряє тим шрифтом, який уже завантажений, а на першому кадрі
 * ним може виявитись запасний, вужчий. Помилитись у бік меншого кегля не
 * страшно, у бік більшого — це текст поверх краю.
 */

/** Середня ширина гліфа важкого гротеска в частках кегля. Montserrat ExtraBold. */
const AVG_ADVANCE = 0.62;

export type FitInput = {
  text: string;
  /** CSS-стек шрифта — той самий, яким текст малюватиметься. */
  fontFamily: string;
  fontWeight?: number | string;
  maxWidth: number;
  maxHeight: number;
  /** Межі перебору. Нижня — це той кегель, менше за який писати вже немає сенсу. */
  max?: number;
  min?: number;
  lineHeight?: number;
  /** Скільки рядків дозволено. Більше трьох у мініатюрі не читається. */
  maxLines?: number;
};

export type FitResult = {
  fontSize: number;
  lines: string[];
};

let ctx: CanvasRenderingContext2D | null | undefined;

function measure(text: string, font: string): number | null {
  if (ctx === undefined) {
    ctx = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  }
  if (!ctx) return null;
  ctx.font = font;
  return ctx.measureText(text).width;
}

/** Ширина рядка: більша з виміряної та оціненої. */
function widthOf(text: string, size: number, family: string, weight: number | string): number {
  const measured = measure(text, `${weight} ${size}px ${family}`) ?? 0;
  return Math.max(measured, text.length * size * AVG_ADVANCE);
}

/** Жадібне перенесення по словах під задану ширину. */
function wrap(
  words: string[],
  size: number,
  family: string,
  weight: number | string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && widthOf(next, size, family, weight) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);

  return lines;
}

export function fitText({
  text,
  fontFamily,
  fontWeight = 800,
  maxWidth,
  maxHeight,
  max = 150,
  min = 44,
  lineHeight = 1.02,
  maxLines = 3,
}: FitInput): FitResult {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { fontSize: max, lines: [] };

  for (let size = max; size >= min; size -= 2) {
    const lines = wrap(words, size, fontFamily, fontWeight, maxWidth);
    if (lines.length > maxLines) continue;
    // Найдовше слово мусить поміщатись саме по собі — інакше воно вилізе за
    // край, скільки рядків йому не дай.
    if (lines.some((l) => widthOf(l, size, fontFamily, fontWeight) > maxWidth)) continue;
    if (lines.length * size * lineHeight <= maxHeight) return { fontSize: size, lines };
  }

  // Не вліз навіть найменшим — віддаємо мінімум і стільки рядків, скільки
  // дозволено. Обрізати краще, ніж малювати поверх краю.
  return {
    fontSize: min,
    lines: wrap(words, min, fontFamily, fontWeight, maxWidth).slice(0, maxLines),
  };
}
