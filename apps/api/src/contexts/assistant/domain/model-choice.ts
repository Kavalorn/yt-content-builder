import type { ModelInfo, Profile, ProviderId } from "@ycb/contracts";

/**
 * Правила вибору моделі: що кому годиться і за що питають дозволу.
 *
 * Тут навмисно немає жодного виклику назовні — це чисті правила, і саме тому
 * їх можна перевірити тестом, а не прогоном за гроші.
 */

/** Рушій, яким ходить провайдер. Claude — лише своїм CLI, по підписці. */
export const engineOf = (provider: ProviderId): "cli" | "pi" =>
  provider === "anthropic" ? "cli" : "pi";

/**
 * Чи питати людину перед вибором.
 *
 * Підписка вже оплачена, тариф Groq безкоштовний — питають лише там, де вибір
 * справді відкриває рахунок.
 */
export const needsConfirm = (model: { provider: ProviderId; free: boolean }): boolean =>
  model.provider === "openrouter" && !model.free;

/**
 * Чи годиться модель для такого виду виклику.
 *
 * Саме правило живе в спільному словнику: ним відмовляє сервер і ним же панель
 * гасить рядок моделі. Дві копії одного правила розійшлися б мовчки.
 */
export { modelFits as unfit } from "@ycb/contracts";

/** Модель профілю в каталозі; `null` — такої немає (застарілий вибір). */
export const findModel = (catalog: ModelInfo[], profile: Profile): ModelInfo | null =>
  catalog.find((m) => m.provider === profile.provider && m.id === profile.model) ?? null;

/** Ціна для порівняння: невідома (від'ємна) — в кінець, а не на початок. */
const priceKey = (m: ModelInfo) => (m.price.input < 0 ? Number.POSITIVE_INFINITY : m.price.input);

/**
 * Бесплатні першими, далі — за силою й ціною: так само, як їх читають очима.
 *
 * Недоступні — в самий кінець: вони в списку, щоб про них знали, а не щоб
 * стояти між тими, що можна взяти.
 */
export function sortModels(models: ModelInfo[]): ModelInfo[] {
  return [...models].sort((a, b) => {
    if (!!a.unavailable !== !!b.unavailable) return a.unavailable ? 1 : -1;
    if (a.free !== b.free) return a.free ? -1 : 1;
    if (a.power !== b.power) return b.power - a.power;
    const [pa, pb] = [priceKey(a), priceKey(b)];
    if (pa !== pb) return pa < pb ? -1 : 1;
    // Версії одного сімейства Claude — свіжіші вище: Opus 5 перед Opus 4.8.
    if (a.provider === "anthropic" && b.provider === "anthropic") {
      return b.title.localeCompare(a.title, "en", { numeric: true });
    }
    return a.id.localeCompare(b.id);
  });
}
