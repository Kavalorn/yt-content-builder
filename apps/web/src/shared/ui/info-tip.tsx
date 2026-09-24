"use client";

import { InfoIcon } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/shared/lib";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

/**
 * Пояснення за іконкою ⓘ — єдине місце для «як це працює» і «чому так».
 *
 * На екрані лишається те, з чим працюють: назва, значення, стан, помилка,
 * наступна дія. Абзац під кожним налаштуванням заступає самі налаштування, і
 * читають його один раз, а бачать щоразу. Тому пояснення стоїть поруч із тим,
 * що пояснює, — іконкою, яку відкриє той, кому треба. `bun run lint` не
 * пропускає довгий текст поза нею (`scripts/ui-copy.ts`).
 *
 * Відкривається як підказка, а поводиться як кнопка:
 *  - миша: навели — відкрилось, відвели — закрилось; клік закріплює;
 *  - дотик і клавіатура: натиснули — відкрилось, ще раз, Esc чи клік поза — закрилось.
 * Звичайна підказка (`Tooltip`) на дотик не відкривається зовсім, а посилання
 * всередині неї недосяжні, — тому тут поповер.
 *
 * Не кладіть її всередину `<label>` перед полем: кнопка стала б тим, що підпис
 * позначає. Поруч із полем її ставить `Field` (проп `info`).
 */

type Mode = "hover" | "pinned";

/** Скільки миша має постояти на іконці, щоб це було наміром, а не прольотом. */
const OPEN_DELAY = 120;
/** Скільки чекати, поки миша перейде з іконки на саму підказку. */
const CLOSE_DELAY = 180;

export function InfoTip({
  children,
  label = "Докладніше",
  side = "top",
  align = "center",
  className,
}: {
  children: ReactNode;
  /** Що прочитає екранний диктор замість іконки. */
  label?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  className?: string;
}) {
  const [mode, setMode] = useState<Mode | null>(null);
  const timer = useRef<number | undefined>(undefined);
  // Чи забирала підказка фокус. Якщо ні — і повертати його нікуди: відкрита
  // наведенням, вона не повинна висмикнути курсор із поля, де друкують.
  const focused = useRef(false);

  const cancel = () => window.clearTimeout(timer.current);
  const later = (run: () => void, ms: number) => {
    cancel();
    timer.current = window.setTimeout(run, ms);
  };
  useEffect(() => cancel, []);

  const enter = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (mode) return cancel();
    later(() => setMode((m) => m ?? "hover"), OPEN_DELAY);
  };

  const leave = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || mode === "pinned") return;
    later(() => setMode((m) => (m === "hover" ? null : m)), CLOSE_DELAY);
  };

  return (
    <Popover
      open={mode !== null}
      onOpenChange={(open) => {
        cancel();
        if (!open) setMode(null);
      }}
    >
      <PopoverTrigger
        aria-label={label}
        data-slot="info-tip"
        className={cn(
          "text-muted-foreground/70 hover:text-foreground focus-visible:ring-ring/50 data-[state=open]:text-foreground relative -my-1 inline-flex size-6 shrink-0 cursor-help items-center justify-center rounded-full align-middle transition-colors outline-none focus-visible:ring-[3px]",
          className,
        )}
        onPointerEnter={enter}
        onPointerLeave={leave}
        onClick={(event) => {
          // Своє перемикання замість радіксового: клік по відкритій наведенням
          // підказці має її закріпити, а не закрити.
          event.preventDefault();
          cancel();
          setMode((m) => (m === "pinned" ? null : "pinned"));
        }}
      >
        <InfoIcon className="size-3.5" aria-hidden />
      </PopoverTrigger>

      <PopoverContent
        side={side}
        align={align}
        className="grid gap-2 text-xs leading-relaxed [&_code]:font-mono [&_code]:text-[11px] [&_li]:ml-4 [&_ol]:grid [&_ol]:list-decimal [&_ol]:gap-1 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1"
        onPointerEnter={(event) => event.pointerType === "mouse" && cancel()}
        onPointerLeave={leave}
        onOpenAutoFocus={(event) => {
          focused.current = mode === "pinned";
          if (!focused.current) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          if (!focused.current) event.preventDefault();
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
