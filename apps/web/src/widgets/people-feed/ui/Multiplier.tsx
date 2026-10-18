import { Badge } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import { Flame, isFiery, TONE_CLASS, toneOf } from "@/entities/trend";

/**
 * Множник проти типового поста людини — тими самими межами й кольорами, що в
 * «Статтях». Значок у рамці завжди: без неї звичайний множник (менше ніж
 * удвічі) зливався з числом поруч і не читався. Звичайний лише тихіший.
 */
export function Multiplier({ times, title, className }: { times: number; title?: string; className?: string }) {
  const tone = toneOf(times);
  return (
    <Badge
      variant="outline"
      title={title}
      className={cn(
        "gap-0.5 px-1 py-px font-mono text-xs leading-none",
        TONE_CLASS[tone],
        tone === "plain" && "border-foreground/25 text-foreground/70",
        className,
      )}
    >
      {isFiery(tone) && <Flame value={times} className="size-3" />}
      {fmt.times(times)}
    </Badge>
  );
}
