/**
 * Шаблони мініатюри — рецепти кроку 7.
 *
 * Шаблон несе все, що треба моделі картинок, щоб намалювати кадр: промпт зі
 * змінними (`{{scenario}}`, `{{title}}`…), модель OpenRouter, референси й
 * параметри. Промпт іде моделі прямо — без Клода-перекладача: моделі, що
 * читають довгий текст (Gemini, Muse), самі вирішують, що малювати за
 * сценарієм.
 *
 * Підстановка живе тут, у спільному словнику: сервер робить її на кроці, а
 * пісочниця — для прев'ю й пробного прогону, і розходитись їм нема права.
 */

import { SCRIPT_BLOCK_SPLIT } from "./script";

export type ThumbParamValue = string | number | boolean;

export type ThumbTemplate = {
  id: string;
  name: string;
  /** Опис для себе — чим шаблон відрізняється від сусідів. Моделі не йде. */
  note: string;
  /** Промпт зі змінними `{{…}}`. */
  prompt: string;
  /** Модель OpenRouter (`google/gemini-3.1-flash-image`). */
  model: string;
  /** Референси — шляхи еталонів чи кадрів пісочниці, у порядку для моделі. */
  refs: string[];
  /** Параметри моделі: `size`, `aspect_ratio`, `quality`… */
  params: Record<string, ThumbParamValue>;
  /** `provider.options`: постачальник → його власні параметри. */
  options: Record<string, Record<string, unknown>>;
  /** Скільки кадрів за прогін кроку — кожен окремий платний запит. */
  count: number;
  /**
   * Підкладати файли бібліотеки (логотипи тощо), чию назву знайдено в тексті
   * задачі чи написі, — галочка «З бібліотеки» в пісочниці. Шаблони, збережені
   * до неї, підкладали завжди, тож для них — так.
   */
  library: boolean;
  updatedAt: number;
};

export type ThumbTemplateInput = Omit<ThumbTemplate, "id" | "updatedAt">;

export type ThumbTemplates = {
  templates: ThumbTemplate[];
  /**
   * Шаблон нових задач і задач без свого — у кожного каналу свій: канал →
   * id шаблону. Каналу немає в списку — не обрано, крок спитає. Ключ `""` —
   * коли каналів немає зовсім.
   */
  defaults: Record<string, string>;
  /** Режим `авто`: Клод перевіряє напис на кадрах. Типово вимкнено — іде перший кадр. */
  claudeCheck: boolean;
};

/**
 * Своя картинка задачі для кадру — логотип, фото, скриншот — і що з нею
 * робити. Іде моделі референсом одразу після референсів шаблону, а примітка —
 * у промпт рядком «Image N: …».
 */
export type ThumbImage = {
  path: string;
  note: string;
};

/** Шаблон за замовчуванням каналу; `null` — не обрано. */
export const defaultTemplateOf = (state: ThumbTemplates | undefined, channel: string | null | undefined): string | null =>
  state?.defaults[channel ?? ""] ?? null;

/** Змінні шаблону — те, що є в задачі на момент кроку мініатюри. */
export const THUMB_VARIABLES = [
  { name: "scenario", hint: "повний текст сценарію" },
  { name: "hook", hint: "перші речення сценарію — зачіпка" },
  { name: "title", hint: "назва задачі" },
  { name: "description", hint: "опис, ідея задачі" },
] as const;

export type ThumbVariable = (typeof THUMB_VARIABLES)[number]["name"];
export type ThumbValues = Partial<Record<ThumbVariable, string>>;

/** Сирі дані задачі, з яких складаються змінні, — однаково на сервері й у панелі. */
export type ThumbSource = {
  title: string;
  description: string;
  script: string | null;
};

const KNOWN = new Set<string>(THUMB_VARIABLES.map((v) => v.name));
const PATTERN = /\{\{\s*([a-z_]+)\s*\}\}/gi;
/** Роздільник блоків у файлі сценарію — усі входження. */
const BLOCK = new RegExp(SCRIPT_BLOCK_SPLIT.source, "gm");
const HOOK_MAX = 600;

export class ThumbTemplateText {
  /** Змінні, що трапляються в тексті, — по разу, у порядку появи. */
  static used(text: string): string[] {
    return [...new Set([...text.matchAll(PATTERN)].map((m) => m[1]!.toLowerCase()))];
  }

  static unknown(text: string): string[] {
    return ThumbTemplateText.used(text).filter((name) => !KNOWN.has(name));
  }

  /**
   * Підстановка. Відома змінна без значення (сценарію ще немає) — порожньо й
   * у `missing`; невідома (одруківка) лишається як є й іде в `unknown`: краще
   * побачити `{{scenrio}}` у промпті, ніж гадати, куди подівся сценарій.
   */
  static render(text: string, values: ThumbValues): { text: string; missing: string[]; unknown: string[] } {
    const missing = new Set<string>();
    const unknown = new Set<string>();
    const out = text.replace(PATTERN, (whole, raw: string) => {
      const name = raw.toLowerCase();
      if (!KNOWN.has(name)) {
        unknown.add(name);
        return whole;
      }
      const value = values[name as ThumbVariable]?.trim();
      if (!value) missing.add(name);
      return value ?? "";
    });
    return { text: out, missing: [...missing], unknown: [...unknown] };
  }

  /** Сирі дані задачі → значення змінних. */
  static values(source: ThumbSource): ThumbValues {
    const script = source.script ? ThumbTemplateText.scenario(source.script) : "";
    return {
      scenario: script,
      hook: ThumbTemplateText.hook(script),
      title: source.title.trim(),
      description: source.description.trim(),
    };
  }

  /** Роздільники блоків — порожнім рядком: моделі вони нічого не кажуть. */
  static scenario(raw: string): string {
    return raw.replace(BLOCK, "").replace(/\n{3,}/g, "\n\n").trim();
  }

  /** Зачіпка — перші речення першого абзацу, не довше за кількасот знаків. */
  static hook(script: string): string {
    const first = script.split(/\n\s*\n/)[0]?.trim() ?? "";
    if (first.length <= HOOK_MAX) return first;
    const sentences = first.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [first];
    let hook = "";
    for (const s of sentences) {
      if (hook && hook.length + s.length > HOOK_MAX) break;
      hook += s;
    }
    return hook.trim() || first.slice(0, HOOK_MAX);
  }
}
