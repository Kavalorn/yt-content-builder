import type { Chapter } from "./retention";

/**
 * Розділи відео з його опису.
 *
 * Крок публікації пише їх в опис сам — «0:00 Вступ», «1:12 Проблема», — і
 * YouTube робить із них розділи в плеєрі. Тут вони потрібні для іншого: на
 * кривій утримання видно, у якому саме розділі глядачі пішли, а не лише на
 * якій секунді.
 *
 * Розбираються й описи відео, викладених руками: формат той самий, бо його
 * задає YouTube, а не ми.
 */

/** Мітка часу на початку рядка, у дужках чи без, і назва після неї. */
const LINE = /^\s*[([]?((?:\d{1,2}:)?\d{1,2}:\d{2})[)\]]?\s*(?:[-–—:|•.]\s*)?(\S.*?)\s*$/;

/** `1:02:03` → 3723. */
function seconds(stamp: string): number {
  return stamp.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
}

/**
 * Розділи з опису, у порядку зростання.
 *
 * Мітки, що йдуть назад або за кінець відео, відкидаються: це вже не розділи,
 * а, скажімо, «на 2:30 у сусідньому відео». Одна мітка — теж не розділи.
 */
export function parseChapters(description: string | null, durationSec: number): Chapter[] {
  if (!description) return [];

  const out: Chapter[] = [];
  for (const line of description.split(/\r?\n/)) {
    const match = LINE.exec(line);
    if (!match) continue;

    const at = seconds(match[1]!);
    const title = match[2]!.trim();
    if (durationSec > 0 && at >= durationSec) continue;
    if (out.length > 0 && at <= out.at(-1)!.at) continue;
    out.push({ at, title });
  }

  return out.length >= 2 ? out : [];
}
