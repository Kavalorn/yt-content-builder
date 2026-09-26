import { DESCRIPTION_MAX, TITLE_MAX } from "./card";

export type CardChapter = { i?: number; at?: unknown; title: string };

export type ParsedCard = {
  titles: string[];
  hook: string | null;
  chapters: CardChapter[];
  tags: string[];
  hashtags: string[];
  description: string | null;
};

type Loose = Partial<Record<keyof ParsedCard, unknown>>;

const CONTROL_ESCAPES: Record<string, string> = { "\n": String.raw`\n`, "\r": String.raw`\r`, "\t": String.raw`\t` };

/**
 * Відповідь моделі на картку. Модель майже завжди додає абзац поза JSON,
 * тож шукаємо останній об'єкт, який розбирається. Порожній результат — не
 * помилка: панель просто не покаже підказок.
 */
export class CardReply {
  static parse(text: string): ParsedCard {
    const parsed = CardReply.lastObject(text);
    if (!parsed) return { titles: [], hook: null, chapters: [], tags: [], hashtags: [], description: null };

    return {
      titles: CardReply.strings(parsed.titles).slice(0, 3).map((t) => t.slice(0, TITLE_MAX)),
      // Перенос відрізає обіцянку під плеєром на півслові.
      hook: typeof parsed.hook === "string" && parsed.hook.trim() ? parsed.hook.replace(/\s+/g, " ").trim() : null,
      chapters: CardReply.chapters(parsed.chapters),
      tags: CardReply.strings(parsed.tags).slice(0, 20),
      hashtags: CardReply.strings(parsed.hashtags).slice(0, 12),
      description:
        typeof parsed.description === "string" && parsed.description.trim()
          ? parsed.description.trim().slice(0, DESCRIPTION_MAX)
          : null,
    };
  }

  /**
   * Номер секції — домовленість; але секунди й `1:23` — та сама відповідь,
   * і відкидати її через формат означало б платити за повторний виклик.
   */
  static chapterAt(raw: { i?: number; at?: unknown }, sectionStarts: number[]): number | null {
    if (typeof raw.i === "number" && Number.isFinite(raw.i)) {
      const at = sectionStarts[Math.trunc(raw.i)];
      if (at !== undefined) return at;
    }
    if (typeof raw.at === "number" && Number.isFinite(raw.at)) return Math.max(0, raw.at);
    if (typeof raw.at === "string") {
      const parts = raw.at.trim().split(":").map(Number);
      if (parts.length >= 2 && parts.every((n) => Number.isFinite(n))) return parts.reduce((sum, n) => sum * 60 + n, 0);
    }
    return null;
  }

  private static strings(value: unknown): string[] {
    return Array.isArray(value)
      ? value.filter((s): s is string => typeof s === "string" && s.trim().length > 0).map((s) => s.trim())
      : [];
  }

  private static chapters(value: unknown): CardChapter[] {
    if (!Array.isArray(value)) return [];
    return value.flatMap((raw) => {
      if (!raw || typeof raw !== "object") return [];
      const c = raw as { i?: unknown; at?: unknown; title?: unknown };
      const title = typeof c.title === "string" ? c.title.trim() : "";
      return title ? [{ i: typeof c.i === "number" ? c.i : undefined, at: c.at, title }] : [];
    });
  }

  /** Крок назад — явно: `lastIndexOf` з від'ємним індексом зациклився б на нулі. */
  private static lastObject(text: string): Loose | null {
    const end = text.lastIndexOf("}");
    if (end < 0) return null;
    for (let start = text.lastIndexOf("{", end); start >= 0; start -= 1) {
      if (text[start] !== "{") continue;
      const slice = text.slice(start, end + 1);
      const value = CardReply.tryParse(slice) ?? CardReply.tryParse(CardReply.escapeControls(slice));
      if (value && typeof value === "object") return value as Loose;
    }
    return null;
  }

  private static tryParse(raw: string): unknown {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  /** Справжній перенос усередині рядка — формально зламаний JSON, по суті та сама відповідь. */
  private static escapeControls(raw: string): string {
    let out = "";
    let inString = false;
    let escaped = false;
    for (const ch of raw) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        out += ch;
        continue;
      }
      out += inString && CONTROL_ESCAPES[ch] ? CONTROL_ESCAPES[ch] : ch;
    }
    return out;
  }
}
