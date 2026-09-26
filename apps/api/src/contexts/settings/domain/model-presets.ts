/**
 * Набори моделей — ті, що заводять, правлять і прибирають у налаштуваннях.
 *
 * Лежать тут, а не в `config.json`, з тієї ж причини, що й типовий вибір
 * моделі: це рішення, які приймають, дивлячись на рахунок і на те, що вийшло,
 * а не при встановленні. Конфіг дає лише перший засів — поки набори жодного
 * разу не правили, їх список береться звідти.
 *
 * `null` при читанні означає саме це: «ще не правили», а не «порожньо».
 * Порожній список — це свідомо прибрані всі набори, і конфіг їх не повертає.
 */

/** Вибір одного виду виклику в наборі. Типи широкі: у базі лежить чужий JSON. */
export type SavedChoice = { provider?: string; model?: string; effort?: string | null };

export type SavedPreset = {
  id: string;
  label: string;
  note: string | null;
  profiles: Record<string, SavedChoice>;
};

export class ModelPresets {
  static readonly KEY = "assistant_presets";

  static parse(raw: string | null): SavedPreset[] | null {
    if (raw === null || raw === "") return null;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return null;

      const out: SavedPreset[] = [];
      for (const item of parsed) {
        if (!item || typeof item !== "object") continue;
        const row = item as Record<string, unknown>;
        if (typeof row.id !== "string" || typeof row.label !== "string") continue;

        const profiles: Record<string, SavedChoice> = {};
        const raw = row.profiles && typeof row.profiles === "object" ? row.profiles : {};
        for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
          if (!value || typeof value !== "object") continue;
          const choice = value as SavedChoice;
          const saved: SavedChoice = {};
          if (typeof choice.provider === "string") saved.provider = choice.provider;
          if (typeof choice.model === "string") saved.model = choice.model;
          if (choice.effort === null || typeof choice.effort === "string") saved.effort = choice.effort;
          if (Object.keys(saved).length) profiles[key] = saved;
        }

        out.push({
          id: row.id,
          label: row.label,
          note: typeof row.note === "string" && row.note.trim() ? row.note : null,
          profiles,
        });
      }
      return out;
    } catch {
      // Зіпсований запис — як «ще не правили»: наборів із конфігу краще, ніж
      // жодного, а зіпсоване перезапишеться першою ж правкою.
      return null;
    }
  }

  static serialize(list: SavedPreset[]): string {
    return JSON.stringify(list);
  }
}
