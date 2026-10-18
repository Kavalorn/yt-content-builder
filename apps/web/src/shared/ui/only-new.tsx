"use client";

import { cn } from "@/shared/lib";

/**
 * Перемикач «лише нові» — те, що приніс останній обхід стрічки.
 *
 * Число — скільки нових у вікні, без інших відборів. Нових немає, і перемикач
 * не ввімкнений — він тьмяний і не натискається: показати він міг би лише
 * порожнечу. Увімкнений лишається натисканим завжди, щоб було чим вимкнути.
 */
export function OnlyNewToggle({
  on,
  count,
  available,
  onChange,
  className,
}: {
  on: boolean;
  count: number;
  /** Межа «нового» вже є — обходів хоча б два. */
  available: boolean;
  onChange: (on: boolean) => void;
  className?: string;
}) {
  const disabled = !on && (!available || count === 0);
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      title={
        !available
          ? "нове з'явиться після другого обходу"
          : on
            ? "показати все"
            : count === 0
              ? "останній обхід нового не приніс"
              : "лише принесене останнім обходом"
      }
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors disabled:opacity-50",
        on
          ? "border-primary/40 bg-primary/10 text-primary font-medium"
          : "text-muted-foreground hover:bg-accent hover:text-foreground enabled:hover:border-primary/40",
        className,
      )}
      onClick={() => onChange(!on)}
    >
      <span className={cn("size-1.5 rounded-full", available && count > 0 ? "bg-primary" : "bg-muted-foreground/40")} />
      лише нові
      <span className="tabular-nums">{available ? count : "—"}</span>
    </button>
  );
}
