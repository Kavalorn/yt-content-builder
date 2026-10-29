import { lastJsonObject } from "../../../platform/json-reply";

/** Бренд, чий знак людина відкинула (або якого не знайшлось зовсім). */
export type HuntTarget = {
  brand: string;
  /** Назви, за якими бренд упізнають у тексті. */
  aliases: string[];
  /** Файл бібліотеки, який замінити; `null` — знаку ще немає, новий додається. */
  set: string | null;
  file: string | null;
};

/** Адреса, яку Claude назвав знаком бренду, і що це за варіант. */
export type HuntLink = { url: string; note: string };

/** Що людина вже бачила й не взяла — за брендом. */
export type Rejected = { urls: string[]; hashes: string[] };

const LINKS_MAX = 6;
const NOTE_MAX = 80;
/** Скільки відкинутих адрес назвати в промпті — решту відсіє сервер за вмістом. */
const REJECTED_IN_PROMPT = 20;
const REASON_MAX = 500;

export class HuntRules {
  /** Причина зі сторінки — один абзац, без зайвих рядків. */
  static note(raw: unknown): string {
    return typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, REASON_MAX) : "";
  }
}

/** Відповідь Claude: останній JSON, адреси за номером бренду. Чужі номери й не-http — геть. */
export class HuntReply {
  static parse(text: string, count: number): Map<number, HuntLink[]> {
    const out = new Map<number, HuntLink[]>();
    const raw = lastJsonObject(text)?.brands;
    if (!Array.isArray(raw)) return out;
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const b = item as Record<string, unknown>;
      const id = Number(b.id);
      if (!Number.isInteger(id) || id < 1 || id > count || !Array.isArray(b.logos)) continue;
      const links = out.get(id) ?? [];
      for (const logo of b.logos) {
        if (!logo || typeof logo !== "object") continue;
        const l = logo as Record<string, unknown>;
        const url = HuntReply.url(l.url);
        if (!url || links.some((x) => x.url === url)) continue;
        links.push({ url, note: typeof l.note === "string" ? l.note.trim().slice(0, NOTE_MAX) : "" });
        if (links.length >= LINKS_MAX) break;
      }
      out.set(id, links);
    }
    return out;
  }

  private static url(raw: unknown): string | null {
    if (typeof raw !== "string") return null;
    try {
      const url = new URL(raw.trim());
      return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
    } catch {
      return null;
    }
  }
}

/**
 * Промпт пошуку: Claude шукає в мережі й називає адреси картинок, сервер їх
 * завантажує й перевіряє сам. Що людина вже бачила й не взяла — у промпті,
 * щоб не приносити того самого вдруге.
 */
export class HuntPrompt {
  static build(input: { targets: HuntTarget[]; note: string; rejected: Rejected[] }): string {
    const brands = input.targets
      .map((t, i) => {
        const names = t.aliases.filter((a) => a.toLowerCase() !== t.brand.toLowerCase());
        const also = names.length ? ` — also called ${names.join(", ")}` : "";
        const current = t.file ? ` Current file: ${t.file} (rejected).` : " No logo found for it yet.";
        return `#${i + 1} ${t.brand}${also}.${current}`;
      })
      .join("\n");
    const seen = input.targets.flatMap((t, i) =>
      (input.rejected[i]?.urls ?? []).slice(-REJECTED_IN_PROMPT).map((url) => `- #${i + 1}: ${url}`),
    );

    return `You are finding logo images for a YouTube channel's asset library. The logos below were
rejected by the person (or never found), and they want alternatives to choose from.

Why they were rejected: ${input.note || "(not given)"}

Brands:
${brands}
${seen.length ? `\nAlready shown and rejected — do not return these again:\n${seen.join("\n")}\n` : ""}
How to search:
- Use web search and fetch. Good places: the brand's own press kit or brand-assets page;
  Wikimedia Commons (direct file links on upload.wikimedia.org); svgl
  (https://api.svgl.app?search=<name> returns JSON whose "route" is an SVG link, or an
  object with "light" and "dark" links); Simple Icons (https://cdn.simpleicons.org/<slug>);
  gilbarbara/logos (https://cdn.jsdelivr.net/gh/gilbarbara/logos/logos/<name>.svg).
- Return direct links to image files — SVG preferred, otherwise PNG or WebP at least
  256 px wide — not pages that show them. The server downloads each link and drops
  anything that is not an image.
- The video background is dark (#1a1e23): prefer variants that read well on it, unless
  the reason above says otherwise.
- Up to ${LINKS_MAX} links per brand, best first, visibly different from the rejected file
  and from each other (icon vs wordmark, colour vs white, current vs older design).
- "note": a few words on what the variant is ("white wordmark", "icon only, 2024 design").

As the last thing in your reply output JSON and nothing after it:
{"brands":[{"id":1,"logos":[{"url":"https://upload.wikimedia.org/...svg","note":"icon only"}]}]}`;
  }
}
