import { cn } from "@/shared/lib";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

type Option<T extends string> = { value: T; label: string };

/**
 * Вибір одного з кількох рівноправних варіантів.
 *
 * Поверх `ToggleGroup` з одним застереженням: порожнього стану тут не буває.
 * Radix віддає `""`, коли натиснули вже вибране, — таке значення просто
 * ігнорується, інакше повторний клік знімав би режим кроку.
 */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  disabled,
  size = "sm",
  className,
}: {
  value: T;
  options: readonly Option<T>[];
  onChange: (next: T) => void;
  disabled?: boolean;
  size?: "sm" | "default";
  className?: string;
}) {
  return (
    <ToggleGroup
      type="single"
      size={size}
      value={value}
      disabled={disabled}
      className={cn("shrink-0", className)}
      onValueChange={(next) => {
        if (next) onChange(next as T);
      }}
    >
      {options.map((option) => (
        <ToggleGroupItem key={option.value} value={option.value}>
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
