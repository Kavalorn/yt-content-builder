/**
 * Обрані моделі пісочниці — ті, що піднімаються нагору списку.
 *
 * Лежать списком ідентифікаторів у налаштуваннях, у кожної пісочниці під своїм
 * ключем. Порядок у списку — порядок позначення: перша обрана лишається
 * першою, і список не стрибає щоразу, коли зірочку ставлять ще одній моделі.
 */
export class ModelFavorites {
  /** Моделі картинок — ключ лишився з тих часів, коли пісочниця була одна. */
  static readonly IMAGES = "thumbs.imageFavorites";
  static readonly VOICES = "voice.favorites";

  static parse(raw: string | null): string[] {
    if (!raw) return [];
    try {
      const value: unknown = JSON.parse(raw);
      if (!Array.isArray(value)) return [];
      return [...new Set(value.filter((x): x is string => typeof x === "string" && x.length > 0))];
    } catch {
      return [];
    }
  }

  static serialize(ids: readonly string[]): string {
    return JSON.stringify([...new Set(ids)]);
  }

  /** Повторна зірочка місця не міняє: подвійний клік не мусить переставляти список. */
  static toggle(ids: readonly string[], id: string, on: boolean): string[] {
    if (on && ids.includes(id)) return [...ids];
    const rest = ids.filter((x) => x !== id);
    return on ? [...rest, id] : rest;
  }

  /**
   * Обрані — нагорі, у порядку позначення. Решта — новіші вище: у каталогах
   * щомісяця з'являються моделі, і шукати свіжу в хвості незручно.
   */
  static order<T extends { id: string; created: number | null; name: string }>(
    models: readonly T[],
    favorites: readonly string[],
  ): T[] {
    const rank = new Map(favorites.map((id, i) => [id, i]));
    return [...models].sort((a, b) => {
      const fa = rank.get(a.id);
      const fb = rank.get(b.id);
      if (fa !== undefined || fb !== undefined) return (fa ?? Infinity) - (fb ?? Infinity);
      const byDate = (b.created ?? 0) - (a.created ?? 0);
      return byDate || a.name.localeCompare(b.name);
    });
  }
}
