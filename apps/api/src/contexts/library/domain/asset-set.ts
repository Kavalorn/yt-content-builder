import path from "node:path";
import type { AssetSetInput, AssetTone, AssetTrigger, AssetUse } from "@ycb/contracts";
import { MentionIndex } from "./mentions";

const NAME_MAX = 80;
const PROMPT_MAX = 4000;
const ALIAS_MAX = 60;
const ALIASES_MAX = 24;
const TAG_MAX = 40;
const TAGS_MAX = 20;
const FILE = /\.(svg|png|jpe?g|webp)$/i;
const RASTER = /\.(png|jpe?g|webp)$/i;
const ID = /^[a-z0-9][a-z0-9-]{0,62}$/;
const TRIGGERS: readonly AssetTrigger[] = ["mention", "always", "never"];

/** Списки міток файлу для пошуку на сторінці: емоції й категорії. */
export type LabelKind = "tags" | "categories";

/** Що лежить у `set.json` набору: налаштування, назви файлів, заданих руками, і мітки файлів. */
export type AssetManifest = AssetSetInput & { aliases: Record<string, string[]> } & Record<LabelKind, Record<string, string[]>>;

/** Кирилиця в імені теки — латиницею: тека стає частиною шляху в `public/` відео. */
const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ye", ж: "zh", з: "z", и: "y",
  і: "i", ї: "yi", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s",
  т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "yu",
  я: "ya", ё: "yo", ы: "y", э: "e", ъ: "",
};

/**
 * Правила набору бібліотеки: ім'я теки, які файли беруться, що з форми можна
 * зберегти й що прочитати з `set.json`, написаного, можливо, руками.
 */
export class AssetSetRules {
  static readonly MANIFEST = "set.json";
  /** Растрові копії SVG для моделей картинок — SVG вони не беруть. */
  static readonly RASTER_DIR = ".raster";

  static isFile(name: string): boolean {
    return FILE.test(name) && !name.startsWith(".");
  }

  static isRaster(name: string): boolean {
    return RASTER.test(name);
  }

  /**
   * Набір знаків брендів: тека `logos` або набір з «лого» в назві, що не йде
   * «завжди» — той скоріше знак каналу. Вимкнений («ніколи») лишається собою.
   */
  static isLogoSet(set: { id: string; name: string; trigger: AssetTrigger }): boolean {
    return set.id === "logos" || (set.trigger !== "always" && /лого|logo/i.test(set.name));
  }

  /** Набір мемів: тека `memes` або набір з «мем» у назві — у ньому Claude шукає меми за запитом. */
  static isMemeSet(set: { id: string; name: string }): boolean {
    return set.id === "memes" || /мем|meme/i.test(set.name);
  }

  /** Через це ім'я приходить і видалення: `..\..\config.json` зрізається до імені файлу. */
  static safeFile(raw: string): string | null {
    const name = path.basename(raw).trim();
    return name && AssetSetRules.isFile(name) ? name : null;
  }

  static safeId(raw: string): string | null {
    return ID.test(raw) ? raw : null;
  }

  /** Ім'я теки з назви набору: латиниця, цифри й дефіс; зайняте — з числом. */
  static folder(name: string, taken: ReadonlySet<string>): string {
    const latin = [...name.toLowerCase()].map((ch) => TRANSLIT[ch] ?? ch).join("");
    const base =
      latin
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48)
        .replace(/-+$/g, "") || "set";
    let id = base;
    for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
    return id;
  }

  /** Форма набору. Крива назва — відмова з поясненням, а не мовчазне виправлення. */
  static normalize(raw: unknown): AssetSetInput {
    const r = (raw ?? {}) as Record<string, unknown>;
    const name = typeof r.name === "string" ? r.name.trim() : "";
    if (!name) throw new Error("набору потрібна назва");
    if (name.length > NAME_MAX) throw new Error(`назва — до ${NAME_MAX} знаків`);
    const trigger = TRIGGERS.includes(r.trigger as AssetTrigger) ? (r.trigger as AssetTrigger) : "mention";
    return { name, trigger, scenes: AssetSetRules.use(r.scenes), thumb: AssetSetRules.use(r.thumb) };
  }

  /**
   * `set.json` читається поблажливо: його могли написати руками, і крива
   * частина не має коштувати решти. Теки без нього — набір з іменем теки,
   * не підкладений жодному кроку, поки його не ввімкнуть.
   */
  static manifest(raw: unknown, id: string): AssetManifest {
    const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    let input: AssetSetInput;
    try {
      input = AssetSetRules.normalize({ ...r, name: typeof r.name === "string" && r.name.trim() ? r.name : id });
    } catch {
      input = AssetSetRules.normalize({ name: id });
    }
    return {
      ...input,
      aliases: AssetSetRules.perFile(r.aliases, AssetSetRules.aliases),
      tags: AssetSetRules.perFile(r.tags, AssetSetRules.tags),
      categories: AssetSetRules.perFile(r.categories, AssetSetRules.tags),
    };
  }

  /**
   * Мітки файлу — теги й категорії — для пошуку на сторінці. Малими літерами:
   * «Страх» і «страх» мають бути однією міткою у фільтрі, а не двома.
   */
  static tags(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item !== "string") continue;
      const tag = item.trim().replace(/\s+/g, " ").toLowerCase().slice(0, TAG_MAX);
      if (!tag || out.includes(tag)) continue;
      out.push(tag);
      if (out.length >= TAGS_MAX) break;
    }
    return out;
  }

  /** `{ файл: [...] }` з `set.json`: криві імена й порожні списки відкидаються. */
  private static perFile(raw: unknown, clean: (list: unknown) => string[]): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    for (const [file, list] of Object.entries(raw as Record<string, unknown>)) {
      const name = AssetSetRules.safeFile(file);
      const values = clean(list);
      if (name && values.length) out[name] = values;
    }
    return out;
  }

  /**
   * Назви файлу: без порожніх і повторів, не більше двох десятків. Повтор —
   * те, що пошук однаково не розрізнить: «Apple Music» і «applemusic» — одна
   * назва, лишається перша.
   */
  static aliases(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item !== "string") continue;
      const alias = item.trim().replace(/\s+/g, " ").slice(0, ALIAS_MAX);
      const key = MentionIndex.key(alias);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(alias);
      if (out.length >= ALIASES_MAX) break;
    }
    return out;
  }

  /**
   * Назви, коли їх не задавали: `<title>` SVG (у Simple Icons там справжня
   * назва бренду — «Next.js», «Hugging Face») і ім'я файлу без розширення.
   */
  static autoAliases(file: string, svgTitle: string | null): string[] {
    const stem = path.basename(file, path.extname(file)).replace(/[-_.]+/g, " ").trim();
    return AssetSetRules.aliases([svgTitle ?? "", stem]);
  }

  private static use(raw: unknown): AssetUse {
    const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const prompt = typeof r.prompt === "string" ? r.prompt.trim() : "";
    if (prompt.length > PROMPT_MAX) throw new Error(`інструкція — до ${PROMPT_MAX} знаків`);
    return { on: r.on === true, prompt };
  }
}

/** Скільки світла в кольорі: 0 — чорний, 1 — білий. */
function luminance(hex: string): number | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join("") : m[1]!;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

const NAMED: Record<string, string> = { black: "#000000", white: "#ffffff", currentcolor: "#000000" };
const SKIP = new Set(["none", "transparent", "inherit"]);

/**
 * Тон SVG-знаку за його кольорами. Simple Icons дає знак одним кольором, і
 * його типовий колір — чорний: на тлі каналу `#1A1E23` такий знак просто
 * зникає. Модель має знати про це до того, як поставить його в кадр.
 */
export class SvgTone {
  static title(svg: string): string | null {
    const raw = /<title[^>]*>([^<]{1,80})<\/title>/i.exec(svg)?.[1]?.trim();
    if (!raw) return null;
    return raw
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'");
  }

  static of(svg: string): AssetTone | null {
    const colors: string[] = [];
    for (const m of svg.matchAll(/\b(?:fill|stroke|stop-color)\s*(?:=\s*["']|:\s*)([^"';)]+)/gi)) {
      const value = m[1]!.trim().toLowerCase();
      if (SKIP.has(value) || value.startsWith("url(")) continue;
      colors.push(NAMED[value] ?? value);
    }
    // Жодного кольору — SVG малює типовим, тобто чорним.
    const levels = (colors.length ? colors : ["#000000"]).map(luminance);
    if (levels.some((l) => l === null)) return levels.every((l) => l === null) ? null : "color";
    const known = levels as number[];
    if (known.every((l) => l < 0.1)) return "dark";
    if (known.every((l) => l > 0.6)) return "light";
    return "color";
  }
}
