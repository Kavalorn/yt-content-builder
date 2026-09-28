/**
 * Правий край рядка каталогу моделей: ціна, а під нею — місце в рейтингу
 * популярності, коли список за ним і відсортовано. Два рядки, як і зліва
 * (назва й ідентифікатор), — тож рядок від цього не вищає.
 */
export function CatalogTag({ price, rank }: { price: string | null; rank: number | null }) {
  if (!price && rank === null) return null;
  return (
    <span className="text-muted-foreground grid shrink-0 justify-items-end font-mono text-[11px] tabular-nums">
      {price && <span>{price}</span>}
      {rank !== null && <span title="місце в OpenRouter за тиждень">#{rank}</span>}
    </span>
  );
}
