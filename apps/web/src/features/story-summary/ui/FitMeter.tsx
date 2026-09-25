import { cn } from "@/shared/lib";
import { FIT_FILL, FIT_MAX, fitLevel } from "../model/fit";

/**
 * Шкала з десяти поділок — скільки з них заповнено.
 *
 * Не смуга відсотків, а поділки: оцінку ставлять цілим числом від 0 до 10, і
 * шкала мусить показувати саме те, що поставили, а не вдавати точність.
 */
export function FitMeter({ score, className }: { score: number; className?: string }) {
  const level = fitLevel(score);
  return (
    <span className={cn("flex items-center gap-[3px]", className)} aria-hidden>
      {Array.from({ length: FIT_MAX }, (_, i) => (
        <span
          key={i}
          className={cn("h-1.5 w-2 rounded-full", i < score ? FIT_FILL[level] : "bg-muted")}
        />
      ))}
    </span>
  );
}
