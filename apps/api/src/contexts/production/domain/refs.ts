/** Референси — те, з чого пишеться текст. */

export type Reference = {
  url: string;
  /** Що саме звідти взяти. Порожньо — модель вирішує сама. */
  note: string;
};

/**
 * Скільки сторінок за раз має сенс читати.
 *
 * Кожна — окремий похід у мережу всередині одного виклику, і на двадцяти
 * посиланнях сценарій починається за півгодини після натискання кнопки.
 */
const REFS_MAX = 12;

const NOTE_MAX = 200;

/** Маркер списку на початку рядка: люди вставляють посилання саме так. */
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;

/** Тире між адресою й приміткою: у промпті воно вже є, друге ні до чого. */
const DASH = /^[-–—:]+\s*/;

const isWeb = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export type ParseResult =
  | { ok: true; value: Reference[] }
  | { ok: false; error: string };

/** Що модель зробила з адресами: які відкрила, з яких отримала текст, де відмова. */
export type RefReading = {
  opened: Iterable<string>;
  read: Iterable<string>;
  failed: ReadonlyMap<string, string>;
};

export class References {
  static readonly MAX = REFS_MAX;

  /** Рядки з поля форми — у перевірений список. */
  static parse(lines: unknown): ParseResult {
    if (lines === undefined || lines === null) return { ok: true, value: [] };
    if (!Array.isArray(lines)) return { ok: false, error: "референси мають бути списком рядків" };

    const out: Reference[] = [];
    const seen = new Set<string>();

    for (const raw of lines) {
      if (typeof raw !== "string") continue;
      const line = raw.replace(BULLET, "").trim();
      if (!line) continue;

      const [head = "", ...rest] = line.split(/\s+/);
      // Адреса в кутових дужках або в дужках — теж адреса.
      const url = head.replace(/^[<([]+/, "").replace(/[>)\]]+$/, "");

      if (!isWeb(url)) {
        const shown = line.length > 60 ? `${line.slice(0, 60)}…` : line;
        return { ok: false, error: `не схоже на посилання: ${shown}` };
      }

      if (seen.has(url)) continue;
      seen.add(url);
      out.push({ url, note: rest.join(" ").replace(DASH, "").slice(0, NOTE_MAX) });

      if (out.length > REFS_MAX) {
        return { ok: false, error: `забагато посилань: не більше ${REFS_MAX} на одне відео` };
      }
    }

    return { ok: true, value: out };
  }

  /** Кожен референс — прочитаний, не прочитаний (з причиною) чи не відкритий. */
  static outcome(
    refs: Reference[],
    reading: RefReading,
  ): { read: string[]; failed: { url: string; why: string }[]; missed: string[] } {
    const opened = [...reading.opened];
    const read = [...reading.read];
    const failed = [...reading.failed];
    const out = { read: [] as string[], failed: [] as { url: string; why: string }[], missed: [] as string[] };

    for (const ref of refs) {
      const fits = (url: string) => url.startsWith(ref.url);
      const refused = failed.find(([url]) => fits(url));
      if (read.some(fits)) out.read.push(ref.url);
      else if (refused) out.failed.push({ url: ref.url, why: refused[1] });
      else if (opened.some(fits)) out.read.push(ref.url);
      else out.missed.push(ref.url);
    }
    return out;
  }

  /** Референси задачі з бази. Биті дані не привід валити прогін. */
  static fromJson(json: string): Reference[] {
    try {
      const parsed = JSON.parse(json) as unknown;
      return Array.isArray(parsed) ? (parsed as Reference[]) : [];
    } catch {
      return [];
    }
  }
}
