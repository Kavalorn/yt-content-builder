import { lastJsonObject } from "../../../platform/json-reply";

/**
 * Бренд, якому шукають знак: як він зветься, за якими назвами його впізнають
 * у тексті відео й де шукати його знак.
 */
export type BrandRequest = {
  name: string;
  /** Назви, як їх записано в тексті відео: «G P T» для OpenAI. */
  aliases: string[];
  /** Файл бібліотеки, який модель вважає знаком цього бренду. */
  existing: string | null;
  /** Ймовірні slug у Simple Icons, найімовірніший перший. */
  simpleIcons: string[];
  /** Назва статті англійської Вікіпедії — за нею знак береться з Wikidata. */
  wikipedia: string | null;
  /** Офіційний сайт — останнє місце, де шукати знак. */
  domain: string | null;
};

/**
 * Що сталось зі знаком бренду: доданий у бібліотеку, уже був (і текст його
 * називає), уже був, але текст називає бренд інакше — тоді дописано назву, або
 * не знайшовся ніде.
 */
export type BrandLogoStatus = "added" | "linked" | "exists" | "failed";

/**
 * `claude` — людина відкинула знайдений знак і вибрала з того, що знайшов
 * Claude; `manual` — поставила свій файл.
 */
export type LogoSource = "simple-icons" | "wikidata" | "site" | "claude" | "manual";

export type BrandLogo = {
  name: string;
  status: BrandLogoStatus;
  /** Назви, за якими знак знайдуть у тексті цього відео. */
  aliases: string[];
  /** Файл бібліотеки — немає лише в `failed`. */
  file?: { set: string; name: string; path: string };
  source?: LogoSource;
  /** Чому не знайшовся — по кожному джерелу. */
  why?: string;
  /** Коли знак замінено вибраним із пошуку: файл часто зветься так само, і сторінці треба знати, що він інший. */
  replacedAt?: number;
};

const BRANDS_MAX = 20;
const ALIASES_MAX = 8;
const SLUGS_MAX = 4;
const NAME_MAX = 60;

/** Що Simple Icons міняє в назві на слово, а не викидає. */
const SLUG_WORDS: Record<string, string> = { "+": "plus", ".": "dot", "&": "and" };
const SLUG_LETTERS: Record<string, string> = { đ: "d", ħ: "h", ı: "i", ĸ: "k", ŀ: "l", ł: "l", ß: "ss", ŧ: "t", ø: "o" };
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

export class BrandNames {
  /** Slug за правилом самих Simple Icons (`titleToSlug`): «Next.js» → `nextdotjs`. */
  static slug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[+.&]/g, (ch) => SLUG_WORDS[ch]!)
      .replace(/[đħıĸŀłßŧø]/g, (ch) => SLUG_LETTERS[ch]!)
      .normalize("NFD")
      .replace(/[^a-z\d]/g, "");
  }

  /** Домен без схеми, шляху й `www.`; не домен — `null`. */
  static domain(raw: unknown): string | null {
    if (typeof raw !== "string") return null;
    const host = raw
      .trim()
      .toLowerCase()
      .replace(/^[a-z]+:\/\//, "")
      .replace(/[/?#].*$/, "")
      .replace(/^www\./, "");
    return DOMAIN.test(host) ? host : null;
  }
}

/** Відповідь моделі зі списком брендів — останній JSON у ній. */
export class BrandReply {
  static parse(text: string): BrandRequest[] {
    const raw = lastJsonObject(text)?.brands;
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const out: BrandRequest[] = [];
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const b = item as Record<string, unknown>;
      const name = typeof b.name === "string" ? b.name.trim().slice(0, NAME_MAX) : "";
      const key = BrandNames.slug(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({
        name,
        aliases: BrandReply.strings(b.aliases).slice(0, ALIASES_MAX),
        existing: typeof b.existing === "string" && b.existing.trim() ? b.existing.trim() : null,
        simpleIcons: BrandReply.strings(b.simpleIcons)
          .map((s) => s.toLowerCase().replace(/[^a-z\d]/g, ""))
          .filter(Boolean)
          .slice(0, SLUGS_MAX),
        wikipedia: typeof b.wikipedia === "string" && b.wikipedia.trim() ? b.wikipedia.trim() : null,
        domain: BrandNames.domain(b.domain),
      });
      if (out.length >= BRANDS_MAX) break;
    }
    return out;
  }

  private static strings(value: unknown): string[] {
    return Array.isArray(value)
      ? value.filter((s): s is string => typeof s === "string" && s.trim().length > 0).map((s) => s.trim())
      : [];
  }
}

/** Файл бібліотеки, як його бачить модель: ім'я й назви. */
export type LibraryEntry = { file: string; aliases: string[] };

/**
 * Промпт, яким модель називає бренди відео. Знаки шукає сервер — модель лише
 * каже, чий знак показати, як бренд названо в тексті й де його знак шукати.
 */
export class BrandPrompt {
  static build(video: { title: string; script: string; library: LibraryEntry[] }): string {
    const library = video.library.length
      ? video.library.map((e) => `- ${e.file} — ${e.aliases.join(", ")}`).join("\n")
      : "(empty)";

    return `You are preparing on-screen logos for a YouTube video. Name the brands whose logo
should appear next to their name when the narration says it.

TITLE: ${video.title}

The narration script follows. It is fed to a TTS model, so acronyms may be spelled out
letter by letter ("G P T", "N H S") and numbers written as words.

"""
${video.script}
"""

Logo files already in the channel library (file — names it is recognised by):
${library}

Rules:
- Only what the script actually names: companies, organisations, institutions,
  products, platforms, model families, tools, languages and frameworks. People,
  generic terms ("neural network", "GPU"), datasets, benchmarks, papers and file
  formats get no logo.
- A product without a logo of its own takes its maker's: "GPT-6" -> OpenAI,
  "Inception v3" -> Google, "H100" -> NVIDIA. One entry per logo.
- "aliases": the names by which the script refers to this brand, copied exactly as they
  are written in the script ("G P T" when the script says "G P T six Astra"). Only names
  that would point to this brand in any tech video — a product line ("G P T", "ChatGPT",
  "Claude") is fine, a version, model number or common word ("six", "Astra", "V three",
  "Go") is not.
- "existing": the library file above that already is this brand's logo, or null.
- "simpleIcons": likely Simple Icons slugs, most likely first (lowercase letters and
  digits: "nvidia", "huggingface", "nextdotjs"), or [] if you are not sure.
- "wikipedia": the exact title of the English Wikipedia article about the brand whose
  logo to show ("OpenAI", "Stanford University", "National Health Service (England)"),
  or null.
- "domain": its official website domain ("openai.com"), or null.
- At most ${BRANDS_MAX} brands, the most prominent first. If the script names none, return
  an empty list.

As the last thing in your reply output JSON and nothing after it:
{"brands":[{"name":"OpenAI","aliases":["G P T"],"existing":null,"simpleIcons":[],"wikipedia":"OpenAI","domain":"openai.com"}]}`;
  }
}
