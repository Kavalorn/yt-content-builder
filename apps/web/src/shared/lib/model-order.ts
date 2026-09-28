/**
 * Порядок каталогу в пісочницях OpenRouter — картинок і голосу.
 *
 * «Нові» — порядок сервера: обрані нагорі, далі новіші. «Популярні» — місце
 * в рейтингу OpenRouter за використанням за тиждень; чисел використання
 * OpenRouter не дає, лише сам порядок.
 *
 * За ціною сортують лише те, що можна порівняти наперед; модель із ціною за
 * токени виходу стоїть окремою групою після них — скільки токенів вийде кадр
 * чи секунда звуку, знає лише модель, і змішувати ці числа з цінами за штуку
 * означало б брехати про порядок. Моделі без ціни чи без місця в рейтингу —
 * у самому кінці.
 */
export type ModelOrder = "new" | "popular" | "cheap" | "dear";

export const MODEL_ORDERS = [
  { value: "new", label: "нові" },
  { value: "popular", label: "популярні" },
  { value: "cheap", label: "дешевші" },
  { value: "dear", label: "дорожчі" },
] as const satisfies readonly { value: ModelOrder; label: string }[];

/** Збережене у вкладці значення — лише якщо це справді один із порядків. */
export const modelOrder = (value: string): ModelOrder =>
  MODEL_ORDERS.find((o) => o.value === value)?.value ?? "new";

/** `rank`: 0 — значення, яке можна порівняти; 1 — ціна за токени; 2 — не назване. */
export type SortKey = { rank: 0 | 1 | 2; value: number };

/** Сортування стабільне: при однаковому ключі лишається порядок сервера. */
export function sortModels<T extends { popularity: number | null }>(
  list: readonly T[],
  order: ModelOrder,
  priceKey: (item: T) => SortKey,
): T[] {
  if (order === "new") return [...list];
  const key = (item: T): SortKey =>
    order === "popular"
      ? item.popularity === null
        ? { rank: 2, value: 0 }
        : { rank: 0, value: item.popularity }
      : priceKey(item);
  const dir = order === "dear" ? -1 : 1;
  return list
    .map((item) => ({ item, key: key(item) }))
    .sort((a, b) => a.key.rank - b.key.rank || dir * (a.key.value - b.key.value))
    .map(({ item }) => item);
}
