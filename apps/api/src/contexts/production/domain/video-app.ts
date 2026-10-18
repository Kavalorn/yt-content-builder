/**
 * Тека каналу у відео-аппі: як її назвати і що про неї треба знати промпту сцен.
 *
 * Тут лише правила — ні диска, ні процесів. Скільки в теці композицій і чи
 * стоять залежності, з'ясовує шар застосунку.
 */

/** Ім'я теки — латиниця, цифри й дефіс: воно стає частиною шляхів і команд. */
const NAME = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

/** Що в теці вже є з того, на що спирається промпт сцен. */
export type AppKit = {
  example: string | null;
  plumbing: boolean;
  /** Є спільна фінальна заставка: тоді Outro кожного відео — лише вона. */
  endCard: boolean;
  fileBound: string[];
};

/** Компоненти обв'язки — усі разом, бо промпт описує їх одним рядком. */
const PLUMBING = ["BackgroundMusic.tsx", "Bg.tsx", "Overlay.tsx", "Scene.tsx", "studio.ts"];

/** Спільна заставка каналу в `src/shared/`. */
const END_CARD = "EndCard.tsx";

export class VideoAppRules {
  /**
   * Лінт теки каналу — з неї самої: eslint бере спільний конфіг відео-аппи,
   * а tsc — `tsconfig.json` каналу, тож чужий канал сюди не потрапляє. `npm run
   * lint` тут не годиться: без свого `package.json` npm піднявся б до спільного
   * й перевіряв би всі канали разом.
   */
  static readonly LINT = "npx eslint src && npx tsc";

  /** Готове ім'я теки: регістр вирівнюється, решта — як є або відмова. */
  static folder(raw: string): { ok: true; folder: string } | { ok: false; error: string } {
    const name = raw.trim().toLowerCase();
    if (!NAME.test(name)) {
      return {
        ok: false,
        error: "ім'я теки — від трьох латинських літер, цифр чи дефісів, без пробілів: наприклад, second-brain",
      };
    }
    return { ok: true, folder: name };
  }

  /**
   * Ім'я теки з @ручки чи назви каналу. Порожньо — нема з чого: кирилична
   * назва без ручки латиниці не дає, і тоді теку зве id каналу.
   */
  static suggestName(title: string, handle: string | null, id: string): string {
    const slug = (from: string) =>
      from
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40)
        .replace(/-+$/g, "");
    for (const from of [(handle ?? "").replace(/^@/, ""), title, id]) {
      const name = slug(from);
      if (NAME.test(name)) return name;
    }
    return "channel";
  }

  static readonly PLUMBING = PLUMBING;
  static readonly END_CARD = END_CARD;

  /** Маніфест теки. Чужі поля пропускаються: файл могли дописати руками. */
  static readManifest(raw: unknown): { example: string | null } {
    if (!raw || typeof raw !== "object") return { example: null };
    const example = (raw as { example?: unknown }).example;
    return {
      example: typeof example === "string" && /^[\w.-]+$/.test(example) ? example : null,
    };
  }
}
