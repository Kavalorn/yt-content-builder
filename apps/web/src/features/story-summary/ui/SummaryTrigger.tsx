import { FlameIcon, HourglassIcon, LoaderIcon, ScrollTextIcon } from "lucide-react";
import { Button, PopoverTrigger } from "@/shared/ui";
import { cn } from "@/shared/lib";
import { ACCESS_LABEL, FIT_CHIP, FIT_LABEL, FIT_MAX, fitLevel, VIRAL_LABEL } from "../model/fit";
import type { StorySummaryState } from "../model/use-story-summary";

/**
 * Кнопка змісту в рядку новини — і водночас оцінка під канал.
 *
 * Оцінена новина показує число просто на кнопці: відкривати картку, щоб
 * дізнатись «пасує чи ні», не треба. Тло кнопки — рівень оцінки, а число —
 * звичайним чорнилом: колір тут підказка, а не зміст.
 *
 * Невдала спроба фарбує сувій червоним — і так лишається, доки наступна не
 * вдасться: що саме пішло не так, видно в картці.
 *
 * Без підпису — у щільних місцях, де поруч лише значки.
 */
export function SummaryTrigger({
  state,
  label = true,
  className,
}: {
  state: StorySummaryState;
  label?: boolean;
  className?: string;
}) {
  const { fit, summary, busy, queued, error } = state;
  const level = fit ? fitLevel(fit.score) : null;
  const failed = Boolean(error) && !busy;

  const hint = busy
    ? "складаю зміст…"
    : queued
      ? "у черзі на зміст"
      : failed
        ? `не вдалось: ${error!.message} — відкрити`
        : fit && level
          ? `під канал: ${fit.score} з ${FIT_MAX} — ${FIT_LABEL[level]}${
              fit.viral ? `; вірусність: ${fit.viral.score} з ${FIT_MAX} — ${VIRAL_LABEL[fitLevel(fit.viral.score)]}` : ""
            }${fit.access ? `; ${ACCESS_LABEL[fit.access.kind]}` : ""}. Відкрити зміст`
          : summary
            ? "відкрити короткий зміст"
            : `короткий зміст і оцінка під канал — модель прочитає ${state.reads}`;

  return (
    <PopoverTrigger asChild>
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "gap-1 border border-transparent",
          level && FIT_CHIP[level],
          !fit && summary && "text-primary",
          className,
        )}
        aria-label={hint}
        title={hint}
      >
        {busy ? (
          <LoaderIcon className="animate-spin" />
        ) : queued ? (
          <HourglassIcon className="text-muted-foreground" />
        ) : (
          <ScrollTextIcon className={cn(failed && "text-destructive")} />
        )}
        {fit && <span className="font-mono text-xs tabular-nums">{fit.score}</span>}
        {fit?.viral && (
          <span className="text-muted-foreground flex items-center gap-px font-mono text-xs tabular-nums">
            <FlameIcon className="size-3" />
            {fit.viral.score}
          </span>
        )}
        {label && <span>коротко</span>}
      </Button>
    </PopoverTrigger>
  );
}
