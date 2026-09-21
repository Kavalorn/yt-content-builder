/**
 * Розбір `.toon` — файлу таймінгів, який qwen3-tts пише поруч зі склеєним wav.
 *
 * Формат простий і рядковий:
 *
 *     duration: 1239.84
 *     sentences[260]{start,end,text}:
 *       0.84,5.84,Somewhere on a laptop in your team…
 *     words[3605]{start,end,word}:
 *       0.84,1.2,Somewhere
 *
 * Досі його розбирала сама модель: промпт віддавав шлях, і на тому боці
 * з'являвся власноруч написаний python-скрипт, який кликали по разу на акт.
 * Це коштувало півтора десятка зайвих звернень — а кожне звернення
 * перечитує ВЕСЬ контекст, який на той момент уже переріс сто тисяч токенів.
 * Дешевше розібрати тут: файл рядковий, розбір — десять рядків коду.
 */

export type Cue = { start: number; end: number; text: string };

/** Текст — останнє поле, і кома в ньому звичайна річ, тож ріжемо лише двічі. */
function cue(line: string): Cue | null {
  const a = line.indexOf(",");
  const b = line.indexOf(",", a + 1);
  if (a === -1 || b === -1) return null;

  const start = Number(line.slice(0, a));
  const end = Number(line.slice(a + 1, b));
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;

  return { start, end, text: line.slice(b + 1).trim().replace(/^"|"$/g, "") };
}

export type Toon = { duration: number; sentences: Cue[]; words: Cue[] };

export function parseToon(text: string): Toon {
  const out: Toon = { duration: 0, sentences: [], words: [] };
  let into: Cue[] | null = null;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    // Заголовок секції закінчується двокрапкою і перемикає, куди складати далі.
    if (line.startsWith("sentences[")) { into = out.sentences; continue; }
    if (line.startsWith("words[")) { into = out.words; continue; }
    if (line.startsWith("duration:")) { out.duration = Number(line.slice(9).trim()) || 0; continue; }
    if (!into) continue;

    const parsed = cue(line);
    if (parsed) into.push(parsed);
  }

  return out;
}
