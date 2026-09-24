import type { ReactNode } from "react";
import { cn } from "@/shared/lib";
import { Sparkline } from "@/shared/ui";
import type { Delta } from "../model/metrics";
import { DeltaText } from "./DeltaText";

/**
 * Плитка показника: назва, число, зміна й форма кривої.
 *
 * Число — пропорційними цифрами: `tabular-nums` дає кожній ширину нуля, і на
 * такому кеглі воно розповзається. Вирівнювати тут нема чого — плитки стоять
 * поруч, а не стовпчиком.
 *
 * Плитка з `onSelect` — кнопка: натиснута, вона показує свій ряд на великому
 * графіку. Так вибір показника живе там, де людина вже дивиться на число, а не
 * в окремому перемикачі над графіком.
 */
export function KpiTile({
  label,
  hint,
  value,
  delta,
  note,
  trend,
  selected,
  onSelect,
}: {
  label: string;
  hint?: string;
  value: string;
  delta?: Delta | null;
  /** Тихий рядок під числом — коли зміни немає або число потребує пояснення. */
  note?: ReactNode;
  trend?: (number | null)[];
  selected?: boolean;
  onSelect?: () => void;
}) {
  const body = (
    <>
      <span className="text-muted-foreground text-xs" title={hint}>
        {label}
      </span>
      <b className="text-2xl leading-none font-semibold">{value}</b>
      <span className="flex min-h-4 flex-wrap items-center gap-x-2">
        {delta && <DeltaText delta={delta} />}
        {note && <span className="text-muted-foreground text-xs">{note}</span>}
      </span>
      {trend && <Sparkline values={trend} className="mt-1" />}
    </>
  );

  const frame = "bg-card grid content-start gap-1.5 rounded-lg border p-3.5 text-left";

  if (!onSelect) return <div className={frame}>{body}</div>;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        frame,
        "focus-visible:ring-ring/50 transition-colors outline-none focus-visible:ring-2",
        selected ? "border-primary/70 bg-primary/5" : "hover:border-primary/40",
      )}
    >
      {body}
    </button>
  );
}
