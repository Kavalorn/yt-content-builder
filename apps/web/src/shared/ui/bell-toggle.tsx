import { BellIcon, BellRingIcon } from "lucide-react";
import { cn } from "@/shared/lib";
import { Button } from "./button";

/**
 * Дзвіночок «слати нове в Telegram» — біля людини чи джерела.
 *
 * Не галочка: галочка в цих рядках уже є і означає «читати чи пропускати».
 * Дві однакові поруч читались би як одна думка двічі.
 */
export function BellToggle({
  on,
  disabled,
  onToggle,
  className,
}: {
  on: boolean;
  disabled?: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const label = on ? "не слати нове в Telegram" : "слати нове в Telegram";
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("px-1.5", on ? "text-primary hover:text-primary" : "text-muted-foreground", className)}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={on}
      onClick={onToggle}
    >
      {on ? <BellRingIcon /> : <BellIcon />}
    </Button>
  );
}
