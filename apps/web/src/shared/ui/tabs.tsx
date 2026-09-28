import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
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
 * на рівень нижче. І рух той самий: підсвітка — окрема плашка, що переїжджає до
 * натиснутої вкладки, а вміст заїжджає з того боку, куди гортали
 * (`useTabEnter`). Коли фон просто перескакував, око не встигало помітити, що
 * під вкладками тепер інший екран, — особливо коли обидва починаються з картки.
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
  const strip = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const index = options.findIndex((o) => o.value === value);
  const [box, setBox] = useState<Box | null>(null);

  /*
   * Розміри плашка знімає з живої кнопки, а не рахує: на вузькому вікні
   * вкладки переносяться на другий рядок. Замір — до малювання, щоб на першому
   * кадрі плашка вже стояла на місці, а не виїжджала з кута.
   */
  useLayoutEffect(() => {
    const place = () => {
      const host = strip.current;
      const item = items.current[index];
      if (!host || !item) return;
      const a = host.getBoundingClientRect();
      const b = item.getBoundingClientRect();
      setBox({ x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height });
    };

    place();

    const watch = new ResizeObserver(place);
    if (strip.current) watch.observe(strip.current);
    return () => watch.disconnect();
  }, [index]);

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
    <div ref={strip} role="tablist" aria-label={label} className={cn("relative flex items-center gap-1", className)}>
      {box && (
        /*
         * Лежить під підписами й нічого не ловить: клацання має діставатись
         * вкладки. Перша поява — без руху: переходи не грають на щойно
         * створеному вузлі, і відкрита сторінка не «приїжджає» на свою вкладку.
         */
        <span
          aria-hidden
          className={cn(
            "bg-primary/10 ring-primary/20 pointer-events-none absolute top-0 left-0 rounded-lg ring-1",
            "motion-safe:transition-[transform,width,height] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]",
          )}
          style={{ transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h }}
        />
      )}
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
              // `relative` — щоб підпис лежав над плашкою: інакше позиційована
              // плашка малювалась би поверх звичайних кнопок.
              "relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ring-1 ring-transparent transition-colors duration-200 outline-none",
              "focus-visible:ring-ring/50 focus-visible:ring-[3px]",
              on
                ? // Доки плашку не заміряно (розмітка з сервера), фон — на самій кнопці.
                  cn("text-primary", !box && "bg-primary/10 ring-primary/20")
                : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
            )}
          >
            {Icon && (
              <Icon
                className={cn(
                  "size-4 motion-safe:transition motion-safe:duration-200",
                  on ? "scale-110" : "opacity-70",
                )}
              />
            )}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Де стоїть поточна вкладка — у координатах самої смуги. */
type Box = { x: number; y: number; w: number; h: number };

/**
 * Звідки заїжджає вміст вкладки: з того боку, куди гортали.
 *
 * Вкладка правіше — вміст приходить справа, лівіше — зліва; тим самим рухом, що
 * й сторінки між розділами шапки. Першої появи рух не стосується: сторінка вже
 * заїхала сама. Вміст треба покласти в обгортку з ключем-вкладкою — анімація на
 * вхід грає лише на новому вузлі.
 *
 * Напрям тримається в стані, а не рахується щоразу: сторінка перемальовується й
 * посеред руху, і клас, що зник би на першому ж перемальовуванні, обірвав би
 * рух стрибком. Вкладку міняють не лише кліком по ній (позначка теми на дошці
 * відкриває «Інтерес»), тому бік рахується зі зміни значення, а не з кліку.
 */
export function useTabEnter<T extends string>(value: T, order: readonly T[]): string {
  const [shown, setShown] = useState(value);
  const [enter, setEnter] = useState<"next" | "prev" | null>(null);

  if (shown !== value) {
    setShown(value);
    setEnter(order.indexOf(value) > order.indexOf(shown) ? "next" : "prev");
  }

  return enter === "next"
    ? "motion-safe:animate-page-next"
    : enter === "prev"
      ? "motion-safe:animate-page-prev"
      : "";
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
