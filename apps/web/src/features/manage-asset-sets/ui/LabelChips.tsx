import { useState } from "react";
import { Badge } from "@/shared/ui";
import { visibleTags, type TagCount } from "../model/filter";

/**
 * Рядок міток фільтра — категорій чи емоцій: підпис, мітки з кількістю
 * файлів і «ще», коли одиночних забагато. Клік вибирає мітку, другий — знімає.
 */
export function LabelChips({
  title,
  labels,
  selected,
  onSelect,
}: {
  title: string;
  labels: TagCount[];
  selected: string | null;
  onSelect: (next: string | null) => void;
}) {
  const [all, setAll] = useState(false);
  if (labels.length === 0) return null;
  const chips = visibleTags(labels, all, selected);
  const hidden = labels.length - visibleTags(labels, false, null).length;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted-foreground w-20 shrink-0 text-xs">{title}</span>
      {chips.map(({ tag, count }) => (
        <Badge key={tag} asChild variant={selected === tag ? "default" : "secondary"} className="cursor-pointer">
          <button type="button" aria-pressed={selected === tag} onClick={() => onSelect(selected === tag ? null : tag)}>
            {tag}
            <span className="tabular-nums opacity-60">{count}</span>
          </button>
        </Badge>
      ))}
      {hidden > 0 && (
        <button type="button" className="text-primary text-xs hover:underline" onClick={() => setAll(!all)}>
          {all ? "менше" : `ще ${hidden}`}
        </button>
      )}
    </div>
  );
}
