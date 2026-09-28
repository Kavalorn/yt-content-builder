import { useRef, type KeyboardEvent, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib";

type Tab<T extends string> = { value: T; label: string; icon?: LucideIcon };

const tabId = (id: string, value: string) => `${id}-tab-${value}`;
const panelId = (id: string, value: string) => `${id}-panel-${value}`;

/**
 * Вкладки: кілька екранів під однією адресою, видно один.
 *
 * Зовні схоже на `Segmented`, але це інше. Перемикач міняє режим того, що вже
 * на екрані, а вкладка підміняє сам екран — і читач екрана має почути саме
 * «вкладка, 1 з 2». Стрілки ходять між вкладками, а Tab веде одразу у вміст,
 * а не по кожній вкладці: так поводиться будь-який список вкладок.
 *
 * Вигляд — як у смуги розділів у шапці: це той самий жест «куди дивлюсь», лише
 * на рівень нижче.
 *
 * Вміст вкладки загортають у `TabPanel` з тим самим `id` — він зв'язує панель
 * із її вкладкою.
 */
export function Tabs<T extends string>({
  id,
  value,
  options,
  onChange,
  label,
  className,
}: {
  id: string;
  value: T;
  options: readonly Tab<T>[];
  onChange: (next: T) => void;
  label?: string;
  className?: string;
}) {
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent, i: number) => {
    const last = options.length - 1;
    const next =
      event.key === "ArrowRight"
        ? (i === last ? 0 : i + 1)
        : event.key === "ArrowLeft"
          ? (i === 0 ? last : i - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    onChange(options[next]!.value);
    items.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className={cn("flex items-center gap-1", className)}>
      {options.map((option, i) => {
        const on = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            ref={(el) => {
              items.current[i] = el;
            }}
            type="button"
            role="tab"
            id={tabId(id, option.value)}
            aria-selected={on}
            aria-controls={panelId(id, option.value)}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, i)}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1 transition-colors duration-200 outline-none",
              "focus-visible:ring-ring/50 focus-visible:ring-[3px]",
              on
                ? "bg-primary/10 text-primary ring-primary/20"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/60 ring-transparent",
            )}
          >
            {Icon && <Icon className={cn("size-4", !on && "opacity-70")} />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({
  id,
  value,
  className,
  children,
}: {
  id: string;
  value: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={panelId(id, value)}
      aria-labelledby={tabId(id, value)}
      className={className}
    >
      {children}
    </div>
  );
}
