import type { AssetFile } from "@/shared/api";

/**
 * Пошук файлів у наборі — на сторінці, без сервера: файли набору вже тут.
 *
 * Запит шукається в імені, назвах, категоріях і тегах; мітка з рядка
 * категорій чи емоцій звужує до файлів, що її мають, а обидві разом — до тих,
 * що мають обидві. Так мем знаходять і за назвою («drake»), і за емоцією
 * («сарказм»), і за тим, який він («brainrot»).
 */

/** Від скількох файлів набору потрібен пошук: менше — їх видно й так. */
export const SEARCH_FROM = 13;

/** Скільки міток показувати всіма одразу; більше — спершу ті, що в кількох файлів. */
export const TAGS_AT_ONCE = 24;

/** Мітки файлу, за якими фільтрують: емоції й категорії. */
export type LabelKind = "tags" | "categories";

export type TagCount = { tag: string; count: number };

/** Вибрані мітки фільтра; `null` — за цим рядком не звужується. */
export type LabelFilter = Record<LabelKind, string | null>;

/**
 * Мітки для рядка фільтра. Одиночна мітка фільтром нічого не звужує — вона
 * веде до одного файлу, і такий знайдуть пошуком; тож коли міток багато,
 * одиночні ховаються за «ще».
 */
export function visibleTags(tags: TagCount[], all: boolean, selected: string | null): TagCount[] {
  if (all || tags.length <= TAGS_AT_ONCE) return tags;
  return tags.filter((t) => t.count > 1 || t.tag === selected);
}

/** Усі мітки набору одного виду — найчастіші спершу: ними фільтрують найчастіше. */
export function labelsOf(files: AssetFile[], kind: LabelKind): TagCount[] {
  const counts = new Map<string, number>();
  for (const file of files) for (const tag of file[kind]) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "uk"));
}

export function filterFiles(files: AssetFile[], query: string, labels: LabelFilter): AssetFile[] {
  const q = query.trim().toLowerCase();
  return files.filter((file) => {
    if (labels.tags && !file.tags.includes(labels.tags)) return false;
    if (labels.categories && !file.categories.includes(labels.categories)) return false;
    if (!q) return true;
    return [file.name, ...file.aliases, ...file.categories, ...file.tags].some((text) => text.toLowerCase().includes(q));
  });
}
