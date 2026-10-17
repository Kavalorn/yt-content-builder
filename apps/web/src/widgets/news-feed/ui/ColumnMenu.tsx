import type { ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, ListFilterIcon, XIcon } from "lucide-react";
import type { SortDir, StorySort } from "@/shared/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";
import { cn } from "@/shared/lib";
import {
  dropOrder,
  orderWith,
  shownOrder,
  SORT_WAYS,
  STORY_SORTS,
  storySortDir,
  type StoryOrder,
} from "@/entities/news";

/**
 * Заголовок стовпця щільного списку — він же його пульт.
 *
 * Клік відкриває меню: порядок за цим стовпцем і, де є, відбір за ним. Нічого
 * не треба шукати над таблицею — що робиться зі стовпцем, робиться в ньому, і
 * там само видно стан: стрілка й номер щабля, якщо за стовпцем шикують, лійка
 * й коротке значення, якщо за ним відбирають.
 *
 * Новий порядок дописується після вже поставлених — перший поставлений
 * лишається головним. «Лише за цим» — для тих, хто хоче почати з чистого.
 */

export type OrderControl = {
  /** Поставлене людиною; порожнє — порядок за замовчуванням. */
  order: StoryOrder[] | undefined;
  onOrder: (order: StoryOrder[]) => void;
};

export function ColumnMenu({
  sortKey,
  label,
  control,
  state,
  filtered = false,
  filter,
  align = "end",
}: {
  sortKey: StorySort;
  /** Що написано в заголовку; без нього — назва порядку. */
  label?: ReactNode;
  control: OrderControl;
  /** Поточний відбір дрібно поруч із назвою: «7д», «≥8». */
  state?: ReactNode;
  /** Відбір за цим стовпцем звужує стрічку — лійка в кольорі. */
  filtered?: boolean;
  /** Розділ відбору в меню, під порядком. */
  filter?: ReactNode;
  align?: "start" | "end";
}) {
  const { order, onOrder } = control;
  const shown = shownOrder(order);
  const explicit = Boolean(order?.length);
  const at = shown.findIndex((o) => o.sort === sortKey);
  const step = shown[at];
  const known = STORY_SORTS.find((s) => s.value === sortKey);
  const natural = storySortDir(sortKey);
  const ways: SortDir[] = natural === "asc" ? ["asc", "desc"] : ["desc", "asc"];

  const place = step
    ? shown.length > 1
      ? `${at + 1}-й з ${shown.length}`
      : null
    : explicit
      ? `стане ${shown.length + 1}-м`
      : null;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={known ? `${known.label}: ${known.hint}` : undefined}
          className={cn(
            "group/head -mx-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 whitespace-nowrap transition-colors outline-none",
            "hover:bg-accent hover:text-foreground focus-visible:ring-ring/50 focus-visible:ring-[3px]",
            "data-[state=open]:bg-accent data-[state=open]:text-foreground",
            (step || filtered) && "text-foreground",
          )}
        >
          {label ?? known?.label ?? sortKey}
          {state !== undefined && state !== null && (
            <span className="text-muted-foreground font-normal tabular-nums">{state}</span>
          )}
          {filtered && <ListFilterIcon className="text-primary size-3 shrink-0" aria-label="відібрано" />}
          {step ? (
            <span className="text-primary inline-flex shrink-0 items-start">
              {step.dir === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />}
              {shown.length > 1 && (
                <span className="-mt-0.5 font-mono text-[9px] leading-none tabular-nums">{at + 1}</span>
              )}
            </span>
          ) : (
            <ChevronDownIcon className="size-3 shrink-0 opacity-0 transition-opacity group-hover/head:opacity-60 group-focus-visible/head:opacity-60 group-data-[state=open]/head:opacity-60" />
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align={align} className="w-60">
        <DropdownMenuLabel className="flex items-center justify-between gap-2">
          <span>Порядок</span>
          {place && <span className="tabular-nums">{place}</span>}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={step?.dir ?? ""}
          onValueChange={(dir) => onOrder(orderWith(order, sortKey, dir as SortDir))}
        >
          {ways.map((dir) => (
            <DropdownMenuRadioItem key={dir} value={dir}>
              {dir === "asc" ? (
                <ArrowUpIcon className="text-muted-foreground size-3.5" />
              ) : (
                <ArrowDownIcon className="text-muted-foreground size-3.5" />
              )}
              {SORT_WAYS[sortKey][dir]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>

        {explicit && (!step || shown.length > 1) && (
          <DropdownMenuItem onSelect={() => onOrder([{ sort: sortKey, dir: step?.dir ?? natural }])}>
            Лише за цим
          </DropdownMenuItem>
        )}
        {explicit && step && (
          <DropdownMenuItem onSelect={() => onOrder(dropOrder(order, sortKey))}>
            <XIcon />
            Прибрати з порядку
          </DropdownMenuItem>
        )}
        {explicit && shown.length > 1 && (
          <DropdownMenuItem onSelect={() => onOrder([])}>Скинути порядок</DropdownMenuItem>
        )}

        {filter && (
          <>
            <DropdownMenuSeparator />
            {filter}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Розділ відбору в меню стовпця: заголовок і варіанти, з яких вибраний один. */
export function MenuChoice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: ReactNode; meta?: ReactNode }[];
  onChange: (value: string) => void;
}) {
  return (
    <>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
        {options.map((o) => (
          <DropdownMenuRadioItem key={o.value} value={o.value}>
            <span className="min-w-0 flex-1 truncate">{o.label}</span>
            {o.meta !== undefined && (
              <span className="text-muted-foreground text-xs tabular-nums">{o.meta}</span>
            )}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  );
}
