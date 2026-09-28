import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { Badge } from "@/shared/ui";
import { cn } from "@/shared/lib";
import type { InterestMomentum, InterestSource } from "@/shared/api";
import { MOMENTUM_CLASS, momentumLabel, SOURCE_LABEL, SOURCE_SHORT, toneOfMomentum } from "../model/view";

/**
 * Тема з тим, як вона зараз іде: «Bun ↗ +80 %».
 *
 * Значок, а не текст: на картці відео він стоїть поруч із множником і має
 * читатись тим самим жестом. Стрілка й неон — лише для росту; спад і рівне —
 * приглушено, бо це не привід щось робити, а довідка.
 */
export function TopicChip({
  title,
  momentum,
  source,
  onClick,
  className,
}: {
  /** Без назви — лише зміна: у списку тем назва вже стоїть поруч. */
  title?: string;
  momentum: InterestMomentum | null;
  source: InterestSource | null;
  onClick?: () => void;
  className?: string;
}) {
  const tone = toneOfMomentum(momentum);
  const label = momentumLabel(momentum);
  // Порожній значок нічого не каже — краще без нього.
  if (!title && label === "—") return null;
  const hint = source
    ? `інтерес до теми за тиждень проти чотирьох попередніх — ${SOURCE_LABEL[source]}: ${label}`
    : "інтерес до теми: чисел ще немає";

  const body = (
    <>
      {tone === "rising" && <TrendingUpIcon />}
      {tone === "falling" && <TrendingDownIcon />}
      {title && <span className="max-w-32 truncate">{title}</span>}
      {label !== "—" && (
        <span className="font-mono">
          {source && tone !== "rising" && <span className="opacity-70">{SOURCE_SHORT[source]} </span>}
          {label}
        </span>
      )}
    </>
  );

  return (
    <Badge
      variant="outline"
      asChild={Boolean(onClick)}
      className={cn("px-1.5 py-0", MOMENTUM_CLASS[tone], onClick && "hover:bg-accent cursor-pointer", className)}
      title={hint}
    >
      {onClick ? (
        <button type="button" onClick={onClick}>
          {body}
        </button>
      ) : (
        body
      )}
    </Badge>
  );
}
