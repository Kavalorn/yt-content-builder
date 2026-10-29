import { lastJsonObject } from "../../../platform/json-reply";

/** Мем, який назвав Claude: адреса шаблону, назва, інші назви, категорії й емоції. */
export type MemeLink = { url: string; name: string; aliases: string[]; categories: string[]; tags: string[] };

/**
 * Категорії, з яких починається набір: який це мем — звідки він і з якої
 * хвилі інтернету. Claude бере їх (і ті, що вже є в наборі) й заводить нову
 * лише тоді, коли жодна не пасує: інакше фільтр розсипався б на синоніми.
 */
export const MEME_CATEGORIES = [
  "класика",
  "реакції",
  "brainrot",
  "wojak",
  "мультфільми",
  "аніме",
  "кіно й серіали",
  "знаменитості",
  "тварини",
  "стокові фото",
  "ігри",
  "спорт",
  "програмісти",
];

export type MemeReplyParsed = { memes: MemeLink[]; missing: string[] };

const PROMPT_MAX = 800;
/** Скільки мемів просити за раз: більше — довгий пошук, і вибирати з такої купи вже важко. */
export const MEMES_MAX = 8;
const NAME_MAX = 80;
const MISSING_MAX = 10;
const STEM_MAX = 48;

export class MemeHuntRules {
  /** Запит зі сторінки — один абзац. Порожній — відмова: шукати нема чого. */
  static prompt(raw: unknown): string {
    const text = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, PROMPT_MAX) : "";
    if (!text) throw new Error("напишіть, які меми шукати");
    return text;
  }

  /** Ім'я файлу з назви мему: латиниця, цифри й дефіс — «Stonks» → `stonks`. */
  static stem(name: string): string {
    return (
      name
        .toLowerCase()
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, STEM_MAX)
        .replace(/-+$/g, "") || "meme"
    );
  }
}

/** Відповідь Claude: останній JSON. Не-http адреси, безіменні й повтори — геть. */
export class MemeReply {
  static parse(text: string): MemeReplyParsed {
    const json = lastJsonObject(text);
    const memes: MemeLink[] = [];
    for (const item of Array.isArray(json?.memes) ? json.memes : []) {
      if (!item || typeof item !== "object") continue;
      const m = item as Record<string, unknown>;
      const url = MemeReply.url(m.url);
      const name = typeof m.name === "string" ? m.name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX) : "";
      if (!url || !name || memes.some((x) => x.url === url || x.name.toLowerCase() === name.toLowerCase())) continue;
      memes.push({
        url,
        name,
        aliases: MemeReply.strings(m.aliases),
        categories: MemeReply.strings(m.categories),
        tags: MemeReply.strings(m.tags),
      });
      if (memes.length >= MEMES_MAX) break;
    }
    const missing = MemeReply.strings(json?.missing).slice(0, MISSING_MAX);
    return { memes, missing };
  }

  private static strings(raw: unknown): string[] {
    return Array.isArray(raw)
      ? raw.filter((s): s is string => typeof s === "string" && s.trim().length > 0).map((s) => s.trim().slice(0, NAME_MAX))
      : [];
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
 * Промпт пошуку мемів. Claude шукає в мережі й називає адреси шаблонів, а
 * завантажує й перевіряє їх сервер. Що вже є в наборі — у промпті, щоб не
 * приносити того самого; категорії й емоції, якими набір уже позначено, —
 * щоб фільтр на сторінці не розсипався на синоніми.
 */
export class MemePrompt {
  static build(input: { request: string; existing: string[]; vocabulary: string[]; categories: string[] }): string {
    const categories = [...new Set([...input.categories, ...MEME_CATEGORIES])];
    return `You are adding meme templates to a YouTube channel's thumbnail library. The channel covers AI and
software-developer news for an English-speaking, mostly American audience; the memes are used as
references when its thumbnails are made, so a viewer must recognise them at a glance.

What the person asked for, in their own words (it may name specific memes, describe an emotion or a
situation, or ask for a category such as brainrot; it may be in Ukrainian):
"""
${input.request}
"""
${
  input.existing.length
    ? `\nAlready in the library — do not return these or the same meme under another name:\n${input.existing.map((n) => `- ${n}`).join("\n")}\n`
    : ""
}
Find up to ${MEMES_MAX} meme templates that fit the request. Rules:
- Formats a typical American internet user recognises instantly. Nothing hateful, sexual, or built
  on a real tragedy — the channel is monetised.
- The blank template: the image without captions, or with as little text as possible.
- Use web search and fetch. Good sources: imgflip templates (direct images on i.imgflip.com),
  Know Your Meme (images on i.kym-cdn.com), Wikimedia Commons (upload.wikimedia.org).
- Return direct links to image files (jpg, png or webp, at least 300 px wide) — not pages that show
  them. The server downloads every link and drops anything that is not an image.
- "name": the meme's common English name. "aliases": up to 3 other names people use for it.
- "categories": 1-2 categories — what kind of meme it is (where it comes from, which wave of internet
  culture), not what it says. Pick from: ${categories.join(", ")}. Add a new category (lowercase, in
  Ukrainian unless the internet's own word is English, like "brainrot") only when none of these fits.
  If the request asks for a category, every meme you return must belong to it and list it.
- "tags": 3-5 emotions or situations the meme expresses — in Ukrainian, lowercase, one or two words
  each.${input.vocabulary.length ? ` Reuse these tags already used in the library wherever they fit: ${input.vocabulary.join(", ")}.` : ""}
- If the request names a meme you cannot find a usable image for, list it in "missing".

As the last thing in your reply output JSON and nothing after it:
{"memes":[{"url":"https://i.imgflip.com/xxxxxx.jpg","name":"Stonks","aliases":["Stonks guy"],"categories":["класика"],"tags":["гордість","іронія"]}],"missing":[]}`;
  }
}
