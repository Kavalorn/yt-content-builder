"use client";

import { cloneElement, isValidElement, useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/shared/lib";
import { InfoTip } from "./info-tip";
import { Label } from "./label";

/**
 * Підпис і поле. Поруч із підписом — ⓘ з поясненням і короткий стан справа
 * («12/100», «піде як 1024»).
 *
 * Під полем тексту немає: пояснення живе в `info` і відкривається за
 * іконкою, а стан, що міняється з кожною літерою, стоїть у рядку підпису.
 *
 * Підпис пов'язаний із полем через `id`: клік по ньому ставить курсор у поле.
 * `as="div"` — для кнопки-тригера замість рідного поля (`Select`,
 * `Segmented`): там зв'язувати нема з чим, і підпис лишається просто підписом.
 */
function Field({
  label,
  info,
  meta,
  className,
  children,
  as = "label",
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  label: ReactNode;
  /** Як і чому — за іконкою ⓘ біля підпису. */
  info?: ReactNode;
  /** Короткий стан справа в рядку підпису: лічильник, «піде як …». */
  meta?: ReactNode;
  children: ReactNode;
  as?: "label" | "div";
}) {
  const auto = useId();
  const control = as === "label" && isValidElement<{ id?: string }>(children) ? children : null;
  const id = control ? (control.props.id ?? auto) : undefined;

  return (
    <div data-slot="field" className={cn("grid gap-1.5", className)} {...props}>
      <div className="flex min-h-4 items-center gap-1">
        {id ? (
          <Label htmlFor={id}>{label}</Label>
        ) : (
          <Label asChild>
            <span>{label}</span>
          </Label>
        )}
        {info && <InfoTip>{info}</InfoTip>}
        {meta && (
          <span className="text-muted-foreground ml-auto pl-2 text-xs tabular-nums">{meta}</span>
        )}
      </div>
      {control ? cloneElement(control, { id }) : children}
    </div>
  );
}

/** Поля в один ряд — форма створення тримає так тривалість і голос. */
function FieldRow({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="field-row"
      className={cn("flex flex-wrap items-start gap-3 *:min-w-40 *:flex-1", className)}
      {...props}
    />
  );
}

export { Field, FieldRow };
