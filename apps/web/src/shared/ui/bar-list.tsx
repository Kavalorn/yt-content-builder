"use client";

import { useState } from "react";
import { ExternalLinkIcon } from "lucide-react";
import { cn } from "@/shared/lib";

/**
 * Перелік із частками: джерела, країни, запити, пристрої.
 *
 * Смуга — під рядком, легкою заливкою, а не окремим стовпчиком поруч: назва
 * лишається на повну ширину, і довгий пошуковий запит не доводиться обрізати,
 * щоб вмістити графік. Колір один на всі рядки — перелік не має порядку, і
 * різні кольори казали б про різницю, якої немає; довжина вже каже все.
 *
 * Показує найбільші, решта — за кнопкою: двадцять п'ять пошукових запитів
 * одразу — це стіна, а не відповідь.
 */

export type BarRow = {
  key: string;
  label: string;
  /** 0…1 — від чого смуга. */
  share: number;
  /** Число праворуч — уже відформатоване. */
  value: string;
  /** Друге число — тихіше, перед головним: «42 %», «3 год». */
  aside?: string;
  href?: string | null;
  /** Пояснення на наведення. */
  hint?: string;
};

export function BarList({
  rows,
  limit = 6,
  empty = "немає даних",
  className,
}: {
  rows: BarRow[];
  limit?: number;
  empty?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  if (rows.length === 0) {
    return <p className={cn("text-muted-foreground text-xs", className)}>{empty}</p>;
  }

  const widest = Math.max(...rows.map((r) => r.share), 0.0001);
  const shown = open ? rows : rows.slice(0, limit);
  const rest = rows.length - shown.length;

  return (
    <div className={cn("grid gap-1", className)}>
      <ul className="grid gap-1">
        {shown.map((row) => (
          <li key={row.key} className="relative flex h-7 items-center gap-3 px-2 text-sm" title={row.hint}>
            <span
              aria-hidden
              className="bg-primary/15 absolute inset-y-0 left-0 rounded-r-[4px]"
              style={{ width: `${Math.max(0.5, (row.share / widest) * 100)}%` }}
            />
            {row.href ? (
              <a
                href={row.href}
                target="_blank"
                rel="noreferrer"
                className="hover:text-primary relative inline-flex min-w-0 flex-1 items-center gap-1 transition-colors"
              >
                <span className="truncate">{row.label}</span>
                <ExternalLinkIcon className="text-muted-foreground size-3 shrink-0" />
              </a>
            ) : (
              <span className="relative min-w-0 flex-1 truncate">{row.label}</span>
            )}
            {row.aside && (
              <span className="text-muted-foreground relative shrink-0 text-xs tabular-nums">{row.aside}</span>
            )}
            <span className="relative w-14 shrink-0 text-right text-xs font-medium tabular-nums">{row.value}</span>
          </li>
        ))}
      </ul>
      {(rest > 0 || open) && rows.length > limit && (
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground justify-self-start px-2 text-xs transition-colors"
          onClick={() => setOpen(!open)}
        >
          {open ? "згорнути" : `ще ${rest}`}
        </button>
      )}
    </div>
  );
}
