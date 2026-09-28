/**
 * Популярність моделей — з каталогу OpenRouter, відсортованого за
 * використанням за тиждень (`/models?sort=top-weekly`). Чисел там немає, лише
 * порядок, тож популярність — це місце в ньому, з одиниці.
 */
export const POPULARITY_SORT = "top-weekly";

export function popularityRanks(payload: unknown): Map<string, number> {
  const data = Array.isArray(payload) ? payload : (payload as { data?: unknown } | null)?.data;
  const ranks = new Map<string, number>();
  if (!Array.isArray(data)) return ranks;
  for (const row of data) {
    const id = (row as { id?: unknown } | null)?.id;
    if (typeof id === "string" && id && !ranks.has(id)) ranks.set(id, ranks.size + 1);
  }
  return ranks;
}
