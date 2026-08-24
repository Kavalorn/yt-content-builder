import type { ComponentProps } from "react";
import { cn } from "@/shared/lib";

/**
 * Заглиблена панель під кроком — те, чим знімають паузу.
 *
 * Смужка зліва відділяє «що робити» від «що вийшло»: вище в кроці лежать
 * артефакти, тут — дія. Без неї кнопка «Продовжити» висить просто в тілі
 * кроку, і вісім кроків поспіль перетворюються на суцільну стрічку.
 *
 * Вкладена панель малюється плоскою. Панель мініатюри чи публікації сама
 * містить `ContinueBar`, і друга рамка всередині першої читалась би як ще
 * один рівень, якого немає.
 */
export function ActionPanel({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="action-panel"
      className={cn(
        "bg-sunken border-l-success grid gap-3 rounded-md border border-l-[3px] p-3.5",
        "[&_[data-slot=action-panel]]:rounded-none [&_[data-slot=action-panel]]:border-0 [&_[data-slot=action-panel]]:bg-transparent [&_[data-slot=action-panel]]:p-0",
        className,
      )}
      {...props}
    />
  );
}
