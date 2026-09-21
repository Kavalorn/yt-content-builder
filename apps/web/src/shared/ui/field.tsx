import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib";
import { Label } from "./label";

/**
 * Підпис, поле й пояснення під ним.
 *
 * Обгортка — рідний `<label>`, тож клік по підпису потрапляє в поле; сам
 * підпис малюється компонентом `Label` через `asChild`, інакше вийшла б
 * заборонена вкладеність двох `<label>`.
 *
 * `as="div"` потрібне там, де всередині не рідне поле, а кнопка-тригер
 * (`Select`, `Segmented`): у такому разі `<label>` перекидав би на неї свій
 * власний клік, і список відкривався б і закривався одним натисканням.
 */
function Field({
  label,
  hint,
  className,
  children,
  as: Tag = "label",
  ...props
}: Omit<ComponentProps<"label">, "children" | "ref"> & {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  as?: "label" | "div";
}) {
  const Element = Tag as "label";
  return (
    <Element data-slot="field" className={cn("grid gap-1.5", className)} {...props}>
      <Label asChild>
        <span>{label}</span>
      </Label>
      {children}
      {hint && <span className="text-muted-foreground text-xs leading-snug">{hint}</span>}
    </Element>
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
