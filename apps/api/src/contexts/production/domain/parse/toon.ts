/** Розбір `.toon` — файлу таймінгів, який qwen3-tts пише поруч зі склеєним wav. */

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

export class ToonFormat {
  static parse(text: string): Toon {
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
}
