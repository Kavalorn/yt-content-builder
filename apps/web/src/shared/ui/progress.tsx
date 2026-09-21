import * as ProgressPrimitive from "@radix-ui/react-progress";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib";

/**
 * Смужка поступу.
 *
 * Жолоб навмисно не `bg-sunken`, хоч так і було: `--sunken` збігається з
 * `--muted` один в один, і смужка всередині втопленої панелі — а саме там вона
 * й стоїть у квоті та в обході — зливалася з тлом. Порожня частина зникала, і
 * замість «витрачено 3 з 10» було видно короткий обрубок без початку й кінця.
 *
 * Тому жолоб світліший за будь-яку з наших поверхонь, та ще й обведений
 * зсередини: панелі тут трьох різних відтінків, і колір, який читається на
 * одній, на іншій знову зникає, а тонка рамка видно на всіх.
 */
function Progress({ className, value, ...props }: ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        "bg-secondary ring-border/70 relative h-2 w-full overflow-hidden rounded-full ring-1 ring-inset",
        className,
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="bg-primary h-full w-full flex-1 transition-transform duration-500"
        style={{ transform: `translateX(-${100 - (value ?? 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
