import { lastJsonObject } from "../../../platform/json-reply";
import { DESCRIPTION_MAX, TITLE_MAX } from "./card";

export type CardChapter = { i?: number; at?: unknown; title: string };

/** Скільки варіантів першого рядка опису просимо — з них людина обирає один. */
export const HOOK_IDEAS = 5;

export type ParsedCard = {
  titles: string[];
  /** Варіанти першого рядка опису; перший — той, що модель обрала б сама. */
  hooks: string[];
  chapters: CardChapter[];
  tags: string[];
  hashtags: string[];
  description: string | null;
};

type Loose = Partial<Record<keyof ParsedCard | "hook", unknown>>;

/**
 * Відповідь моделі на картку — останній JSON у ній. Порожній результат — не
 * помилка: панель просто не покаже підказок.
 */
export class CardReply {
  static parse(text: string): ParsedCard {
    const parsed = lastJsonObject(text) as Loose | null;
    if (!parsed) return { titles: [], hooks: [], chapters: [], tags: [], hashtags: [], description: null };

    return {
      titles: CardReply.strings(parsed.titles).slice(0, 3).map((t) => t.slice(0, TITLE_MAX)),
      hooks: CardReply.hooks(parsed),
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

  /**
   * Варіанти першого рядка. Один рядок `hook` — стара форма відповіді, і це
   * теж відповідь: просто вибору з одного.
   */
  private static hooks(parsed: Loose): string[] {
    const raw = CardReply.strings(parsed.hooks);
    if (!raw.length && typeof parsed.hook === "string") raw.push(parsed.hook);
    // Перенос відрізає обіцянку під плеєром на півслові.
    const flat = raw.map((h) => h.replace(/\s+/g, " ").trim()).filter(Boolean);
    return [...new Set(flat)].slice(0, HOOK_IDEAS);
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
}
