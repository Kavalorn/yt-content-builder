import type { ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, RefreshCwIcon, XIcon } from "lucide-react";
import {
  Button,
  OnlyNewToggle,
  SearchInput,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import { cn } from "@/shared/lib";
import type { NewsBoard } from "@/shared/api";
import {
  DEFAULT_SORT,
  FIT_FILTERS,
  isFitFilter,
  NEWS_WINDOWS,
  shownSort,
  STORY_SORTS,
  type NewsFilters,
} from "@/entities/news";

/** Radix не приймає порожнього значення пункту — «усі» мусять мати своє слово. */
const ALL = "all";

/**
 * Відбори стрічки — рядком над таблицею, як у «Людях»: пошук, джерело, вікно,
 * оцінка. Порядок ставлять кліком по заголовку стовпця; тут лише видно, що він
 * не за замовчуванням, і його можна скинути — у «Помітного» стовпця немає.
 */
export function NewsToolbar({
  board,
  filters,
  onFilters,
  updating,
  sweeping,
  summarizeAll,
  onSweep,
}: {
  board: NewsBoard | undefined;
  filters: NewsFilters;
  onFilters: (patch: Partial<NewsFilters>) => void;
  /** На екрані ще попередня добірка: число знайденого до неї не відноситься. */
  updating: boolean;
  /** Обхід іде — або вже видно зі стрічки, або щойно натиснули. */
  sweeping: boolean;
  /** «Коротко всім» — праворуч, поруч із «перечитати». */
  summarizeAll: ReactNode;
  /** Немає, поки обхід уже йде. */
  onSweep?: () => void;
}) {
  const sources = board?.sources ?? [];
  const fit = isFitFilter(filters.fit) ? filters.fit : null;
  const shown = shownSort(filters.sort, filters.dir);
  const custom = shown.sort !== DEFAULT_SORT;
  const sortLabel = STORY_SORTS.find((s) => s.value === shown.sort)?.label ?? shown.sort;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput
        value={filters.q ?? ""}
        onChange={(q) => onFilters({ q })}
        count={filters.q?.trim() && !updating ? board?.page.total : undefined}
        placeholder="пошук статей"
        aria-label="Пошук статей"
      />

      {sources.length > 1 && (
        <Select
          value={filters.sourceId ?? ALL}
          onValueChange={(id) => onFilters({ sourceId: id === ALL ? null : id })}
        >
          <SelectTrigger className="h-8 w-44 text-xs" aria-label="Джерело">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>усі джерела</SelectItem>
            {sources.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.enabled ? s.title : `${s.title} · вимкнене`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Segmented
        value={String(filters.days ?? board?.window.days ?? 7)}
        options={NEWS_WINDOWS}
        onChange={(days) => onFilters({ days: Number(days) })}
      />

      {board?.rateable && (
        <Select
          value={fit === null ? ALL : String(fit)}
          onValueChange={(next) => onFilters({ fit: next === ALL ? null : next === "none" ? "none" : Number(next) })}
        >
          <SelectTrigger className="h-8 w-44 text-xs" aria-label="Оцінка">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>будь-яка оцінка</SelectItem>
            {FIT_FILTERS.map((f) => (
              <SelectItem key={String(f.value)} value={String(f.value)}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <OnlyNewToggle
        on={Boolean(filters.onlyNew)}
        count={board?.counts.new ?? 0}
        available={board?.sweep.newSince != null}
        onChange={(on) => onFilters({ onlyNew: on || undefined })}
      />

      {custom && (
        <button
          type="button"
          className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium"
          title="повернути порядок «Помітне»"
          onClick={() => onFilters({ sort: undefined, dir: undefined })}
        >
          {sortLabel}
          {shown.dir === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />}
          <XIcon className="size-3" />
        </button>
      )}

      <div className="ml-auto flex items-center gap-0.5">
        {summarizeAll}
        <Button
          size="sm"
          variant="ghost"
          className="px-2"
          disabled={!onSweep}
          title="перечитати джерела — квоти YouTube не витрачає"
          aria-label="Перечитати"
          onClick={onSweep}
        >
          <RefreshCwIcon className={cn(sweeping && "animate-spin")} />
        </Button>
      </div>
    </div>
  );
}
