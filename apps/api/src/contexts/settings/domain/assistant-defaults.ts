/**
 * Типовий вибір моделі — той, з яким створюються нові задачі.
 *
 * Лежить тут, а не в `config.json`, з тієї ж причини, що й прапорці: це
 * налаштування, яке правлять із панелі, а не при встановленні. Конфіг лишається
 * шаром машини — що встановлено, де лежить, якими портами ходить, — а вибір
 * моделі змінюють, дивлячись на рахунок.
 *
 * Значення перекриває конфіг, а не замінює його: чого тут немає, береться
 * звідти. Тому порожній запис — це «як у конфігу», а не «нічого».
 */

/** Вибір, збережений панеллю. Типи навмисно широкі: у базі лежить чужий JSON. */
export type SavedProfile = {
  provider?: string;
  model?: string;
  effort?: string | null;
};

export class AssistantDefaults {
  static readonly KEY = "assistant_defaults";

  static parse(raw: string | null): Record<string, SavedProfile> {
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

      const out: Record<string, SavedProfile> = {};
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (!value || typeof value !== "object") continue;
        const row = value as SavedProfile;
        const saved: SavedProfile = {};
        if (typeof row.provider === "string") saved.provider = row.provider;
        if (typeof row.model === "string") saved.model = row.model;
        if (row.effort === null || typeof row.effort === "string") saved.effort = row.effort;
        if (Object.keys(saved).length) out[key] = saved;
      }
      return out;
    } catch {
      // Зіпсований JSON означає «типового вибору немає», а не падіння сервера:
      // конвеєр має працювати на тому, що в конфігу.
      return {};
    }
  }

  static serialize(value: Record<string, SavedProfile>): string {
    return JSON.stringify(value);
  }
}
