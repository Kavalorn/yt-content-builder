/**
 * Відео-аппа: як її назвати і що про неї треба знати промпту сцен.
 *
 * Тут лише правила — ні диска, ні процесів. Скільки в аппі композицій і чи
 * стоять залежності, з'ясовує шар застосунку.
 */

/** Ім'я нової аппи — латиниця, цифри й дефіс: воно стає ім'ям теки й пакета. */
const NAME = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

/**
 * Тека нової аппи: `video-<ім'я>`.
 *
 * Префікс — не прикраса: за ним аппи й шукаються серед сусідів у `apps/`, і
 * за ним же видно, що ця тека — чиєсь відео, а не сервіс.
 */
export function appFolder(raw: string): { ok: true; folder: string } | { ok: false; error: string } {
  const name = raw.trim().toLowerCase().replace(/^video-/, "");
  if (!NAME.test(name)) {
    return {
      ok: false,
      error: "ім'я аппи — від трьох латинських літер, цифр чи дефісів, без пробілів: наприклад, second-brain",
    };
  }
  return { ok: true, folder: `video-${name}` };
}

/** Підказка імені з назви чи @ручки каналу. Порожньо — нема з чого. */
export function suggestName(title: string, handle: string | null): string {
  const from = (handle ?? "").replace(/^@/, "") || title;
  return from
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/**
 * Що в аппі вже є з того, на що спирається промпт сцен.
 *
 * `example` — готова композиція, з якої модель бере форму: `timeline.ts` і
 * `Main.tsx`. Її може назвати сама аппа (файл `ycb.json`), інакше береться
 * остання дописана. `null` — композицій ще немає: це перше відео аппи.
 *
 * `plumbing` — стандартна обв'язка з тієї аппи, з якої все починалось: фонова
 * доріжка, постійний фон, оверлей, обгортка сцени й перемикач рядків таймлайну.
 * Промпт називає їх поіменно лише тоді, коли вони справді є.
 *
 * `fileBound` — спільні компоненти, що читають файли з `public/resources/`:
 * на відео без завантажених ресурсів вони впадуть на рендері.
 */
export type AppKit = {
  example: string | null;
  plumbing: boolean;
  fileBound: string[];
};

/** Компоненти обв'язки — усі разом, бо промпт описує їх одним рядком. */
export const PLUMBING = ["BackgroundMusic.tsx", "Bg.tsx", "Overlay.tsx", "Scene.tsx", "studio.ts"];

/** Маніфест аппи. Чужі поля пропускаються: файл могли дописати руками. */
export function readManifest(raw: unknown): { example: string | null } {
  if (!raw || typeof raw !== "object") return { example: null };
  const example = (raw as { example?: unknown }).example;
  return {
    example: typeof example === "string" && /^[\w.-]+$/.test(example) ? example : null,
  };
}
