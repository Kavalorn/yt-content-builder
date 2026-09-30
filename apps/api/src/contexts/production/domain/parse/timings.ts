/** Розбір `timeline.csv`, який пише qwen3-tts після склейки. */

import { SCRIPT_BLOCK_MARK, SCRIPT_BLOCK_SPLIT } from "@ycb/contracts";

/** Межа блоку в сценарії. */
const BLOCK_MARK = SCRIPT_BLOCK_MARK;

/** Рядок, у якому лише межа; рисок може бути й більше — як у чанкері. */
const BLOCK_SPLIT = SCRIPT_BLOCK_SPLIT;

export type Act = { id: number; start: number; end: number; text: string };

/**
 * Рядки ріжуться по перших `fields-1` комах, а не по всіх.
 *
 * Останнє поле — текст чанка, і кома в ньому звичайна річ. Наївний `split(",")`
 * розсипав би такий рядок на зайві колонки й зсунув би час акта.
 */
function splitRow(line: string, fields: number): string[] {
  const out: string[] = [];
  let rest = line;
  for (let i = 0; i < fields - 1; i++) {
    const at = rest.indexOf(",");
    if (at === -1) break;
    out.push(rest.slice(0, at));
    rest = rest.slice(at + 1);
  }
  out.push(rest);
  return out;
}

export class Timeline {
  static readonly BLOCK_MARK = BLOCK_MARK;

  static readonly BLOCK_SPLIT = BLOCK_SPLIT;

  static parseCsv(text: string): Act[] {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length <= 1) return [];

    // Шапку пише Python, і перед першою назвою колонки в ній стоїть BOM. Без
    // цього зрізу `id` не знаходиться, а колонка часу — знаходиться: помилка
    // виходить тиха й лише в одному полі.
    const header = lines[0]!
      .replace(/^\uFEFF/, "")
      .split(",")
      .map((h) => h.trim().toLowerCase());
    const idx = (name: string) => header.indexOf(name);
    const iId = idx("id");
    const iStart = idx("start");
    const iEnd = idx("end");
    const iText = idx("text");

    const acts: Act[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cells = splitRow(lines[i]!, header.length);
      const start = Number(cells[iStart]);
      const end = Number(cells[iEnd]);
      if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
      acts.push({
        id: Number(cells[iId]) || acts.length + 1,
        start,
        end,
        text: (cells[iText] ?? "").trim().replace(/^"|"$/g, ""),
      });
    }
    return acts;
  }
}
