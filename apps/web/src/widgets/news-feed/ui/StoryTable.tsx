import { Fragment, type ReactNode } from "react";
import { TrendingUpIcon, XIcon } from "lucide-react";
import {
  SearchInput,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { NewsBoard, NewsStory, StorySort } from "@/shared/api";
import {
  FIT_FILTERS,
  isFitFilter,
  isHot,
  NEWS_WINDOWS,
  shownOrder,
  unitsOf,
  type NewsFilters,
} from "@/entities/news";
import { SummaryPreview, SummaryTrigger, useStorySummary } from "@/features/story-summary";
import { ColumnMenu, MenuChoice, type OrderControl } from "./ColumnMenu";
import { bySource, SourceButton, SourceGroupTitle, StoryActions, StoryMultiplier } from "./parts";

/**
 * Щільний список новин — таблицею, і вся стрічка керується з її шапки.
 *
 * Пошук — у заголовку «Новина», порядок і відбір — у меню заголовка свого
 * стовпця: вікно в «Даті», джерело в «Джерелі», оцінка в «Оцінці». Там само й
 * видно, що поставлено. Над таблицею нічого не лишилось, а сама шапка липне під
 * шапкою застосунку: сторінка в п'ятдесят рядків гортається, а керування — ні.
 * Тому таблиця й не прокручується вбік: стовпці, що не влізли, ховаються, а
 * їхнє переїжджає другим рядком під заголовок новини.
 *
 * Шапка стоїть і тоді, коли рядків немає: пошук без збігів мусить лишатись на
 * своєму місці, щоб його можна було виправити.
 *
 * Стовпець «Оцінка» — це кнопки «коротко»: оцінку видно на них, а в шапці
 * стовпця — і порядок за нею, і «коротко всім».
 */

/** Radix не приймає порожнього значення пункту — «усі» мусять мати своє слово. */
const ALL = "all";

const COLUMNS = 9;

function SortHead({
  sortKey,
  control,
  className,
  ...menu
}: Parameters<typeof ColumnMenu>[0] & { className?: string }) {
  const step = shownOrder(control.order).find((o) => o.sort === sortKey);
  return (
    <TableHead
      className={cn("text-right", className)}
      aria-sort={step ? (step.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <ColumnMenu sortKey={sortKey} control={control} {...menu} />
    </TableHead>
  );
}

export function StoryTable({
  board,
  filters,
  onFilters,
  loading,
  updating,
  grouped,
  empty,
  summarizeAll,
  actionsHead,
  onSource,
}: {
  board: NewsBoard | undefined;
  filters: NewsFilters;
  onFilters: (patch: Partial<NewsFilters>) => void;
  loading: boolean;
  /** На екрані ще попередня добірка: число знайденого до неї не відноситься. */
  updating: boolean;
  /** Розкласти за джерелами із заголовками — коли головний порядок «за джерелом». */
  grouped: boolean;
  /** Що показати замість рядків, коли новин немає. */
  empty: ReactNode;
  /** «Коротко всім» — у шапці стовпця оцінок. */
  summarizeAll: ReactNode;
  /** Вигляд і «перечитати» — у шапці стовпця дій. */
  actionsHead: ReactNode;
  onSource: (sourceId: string) => void;
}) {
  const control: OrderControl = { order: filters.order, onOrder: (order) => onFilters({ order }) };
  const stories = board?.stories ?? [];
  const groups = grouped ? bySource(stories) : [{ id: "", title: "", stories }];
  const sources = board?.sources ?? [];
  const rateable = board?.rateable ?? false;

  const picked = sources.find((s) => s.id === filters.sourceId);
  const days = filters.days ?? board?.window.days ?? 7;
  const span = NEWS_WINDOWS.find((w) => w.value === String(days));
  const fit = isFitFilter(filters.fit) ? filters.fit : null;
  const fitShort = FIT_FILTERS.find((f) => f.value === fit)?.short;

  const head = (sortKey: StorySort) => ({ sortKey, control });

  return (
    <div className="@container">
      <Table scroll={false}>
        <TableHeader className="[&_th]:bg-background [&_th]:sticky [&_th]:top-(--shell-top,0px) [&_th]:z-20 [&_th]:h-11 [&_th]:shadow-[inset_0_-1px_0_var(--border)] [&_tr]:border-b-0">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-full">
              <span className="sr-only">Новина</span>
              <span className="flex items-center gap-2">
                {/* Стискається разом зі стовпцем: на вузькому заголовкам новин лишається місце. */}
                <SearchInput
                  value={filters.q ?? ""}
                  onChange={(q) => onFilters({ q })}
                  count={updating ? undefined : board?.page.total}
                  placeholder="пошук статей"
                  aria-label="Пошук статей"
                  className="w-auto max-w-64 min-w-36 flex-1 shrink"
                />
                {/* Стовпця джерела на вузькому немає — тоді відібране джерело видно тут. */}
                {picked && (
                  <button
                    type="button"
                    className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 inline-flex h-7 max-w-36 shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-medium @4xl:hidden"
                    title="показати всі джерела"
                    aria-label={`прибрати відбір «${picked.title}»`}
                    onClick={() => onFilters({ sourceId: null })}
                  >
                    <span className="truncate">{picked.title}</span>
                    <XIcon className="size-3 shrink-0" />
                  </button>
                )}
              </span>
            </TableHead>

            <SortHead
              {...head("source")}
              align="start"
              className="hidden text-left @4xl:table-cell"
              label={picked && <span className="inline-block max-w-32 truncate align-bottom">{picked.title}</span>}
              filtered={Boolean(picked)}
              filter={
                sources.length > 1 && (
                  <MenuChoice
                    label="Лише джерело"
                    value={filters.sourceId ?? ALL}
                    onChange={(id) => onFilters({ sourceId: id === ALL ? null : id })}
                    options={[
                      { value: ALL, label: "Усі джерела" },
                      ...sources.map((s) => ({
                        value: s.id,
                        label: s.enabled ? s.title : `${s.title} · вимкнене`,
                        meta: s.fresh,
                      })),
                    ]}
                  />
                )
              }
            />
            <SortHead {...head("outlier")} label="×" />
            <SortHead {...head("growth")} label="/год" className="hidden @2xl:table-cell" />
            <SortHead {...head("score")} className="hidden @5xl:table-cell" />
            <SortHead {...head("comments")} label="Комент." className="hidden @5xl:table-cell" />
            <SortHead
              {...head("fresh")}
              className="hidden @2xl:table-cell"
              state={span?.label}
              filter={
                <MenuChoice
                  label="За останні"
                  value={String(days)}
                  onChange={(next) => onFilters({ days: Number(next) })}
                  options={NEWS_WINDOWS.map((w) => ({ value: w.value, label: w.title }))}
                />
              }
            />

            {rateable ? (
              <TableHead className="text-right">
                <span className="inline-flex items-center gap-1">
                  <ColumnMenu
                    {...head("fit")}
                    state={fitShort}
                    filtered={fit !== null}
                    filter={
                      <MenuChoice
                        label="Відібрати"
                        value={fit === null ? ALL : String(fit)}
                        onChange={(next) =>
                          onFilters({ fit: next === ALL ? null : next === "none" ? "none" : Number(next) })
                        }
                        options={[
                          { value: ALL, label: "будь-яка оцінка" },
                          ...FIT_FILTERS.map((f) => ({ value: String(f.value), label: f.label })),
                        ]}
                      />
                    }
                  />
                  {summarizeAll}
                </span>
              </TableHead>
            ) : (
              <TableHead className="text-right">
                <span className="inline-flex items-center gap-1">
                  Зміст
                  {summarizeAll}
                </span>
              </TableHead>
            )}

            <TableHead className="w-0 pr-0 text-right">
              <span className="sr-only">Дії</span>
              {actionsHead}
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading && !board ? (
            Array.from({ length: 8 }, (_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                <TableCell colSpan={COLUMNS} className="py-2">
                  <Skeleton className="h-6" />
                </TableCell>
              </TableRow>
            ))
          ) : stories.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={COLUMNS} className="py-8 text-center">
                <div className="inline-block text-left">{empty}</div>
              </TableCell>
            </TableRow>
          ) : (
            groups.map((group, i) => (
              <Fragment key={`${group.id}-${i}`}>
                {group.id && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={COLUMNS} className="bg-sunken/60 py-1.5">
                      <SourceGroupTitle
                        id={group.id}
                        title={group.title}
                        sources={sources}
                        onSource={onSource}
                      />
                    </TableCell>
                  </TableRow>
                )}
                {group.stories.map((story) => (
                  <Row key={story.id} story={story} onSource={onSource} />
                ))}
              </Fragment>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function Row({ story, onSource }: { story: NewsStory; onSource: (sourceId: string) => void }) {
  const summary = useStorySummary(story);

  return (
    <SummaryPreview state={summary} side="right">
      <TableRow className={cn(story.hidden && "opacity-50", summary.open && "bg-accent/40")}>
        {/* `max-w-0` при `w-full` — єдиний спосіб дати клітинці таблиці обрізати
            текст, а не розпирати собою всю таблицю. На вузькій стрічці заголовку
            лишається кілька слів у рядок, тож там він займає два. */}
        <TableCell className="w-full max-w-0 py-1.5">
          <a
            href={story.url}
            target="_blank"
            rel="noreferrer"
            className="block truncate text-sm font-medium hover:underline @max-xl:line-clamp-2 @max-xl:whitespace-normal"
            title={story.title}
          >
            {story.title}
          </a>
          {/* Те, чиї стовпці не влізли, — другим рядком; кожне ховається разом зі своїм стовпцем. */}
          <div className="text-muted-foreground flex min-w-0 gap-x-2 text-xs @5xl:hidden">
            <span className="min-w-0 truncate @4xl:hidden">
              <SourceButton story={story} onSource={onSource} />
            </span>
            <span className="shrink-0 @2xl:hidden">{fmt.age(story.ageHours)}</span>
            {story.score !== null && (
              <span className="shrink-0">
                {story.score} {unitsOf(story.sourceKind).score}
              </span>
            )}
          </div>
        </TableCell>

        {/* Обмеження ширини — на обгортці: на саму клітинку таблиці браузери
            `max-width` не застосовують. */}
        <TableCell className="text-muted-foreground hidden text-xs @4xl:table-cell">
          <div className="max-w-36 truncate">
            <SourceButton story={story} onSource={onSource} />
          </div>
        </TableCell>

        <TableCell className="text-right">
          {story.outlier === null ? (
            <span className="text-muted-foreground text-xs">—</span>
          ) : (
            <StoryMultiplier story={story} />
          )}
        </TableCell>

        <TableCell className="hidden text-right text-xs tabular-nums @2xl:table-cell">
          {story.growth === null ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <span
              className={cn("inline-flex items-center gap-0.5", isHot(story) && "text-primary")}
              title={
                isHot(story)
                  ? "розганяється: між двома останніми обходами набирало швидше, ніж у середньому"
                  : "балів за годину між двома останніми обходами"
              }
            >
              {isHot(story) && <TrendingUpIcon className="size-3" />}
              {Math.round(story.growth)}
            </span>
          )}
        </TableCell>

        <TableCell className="hidden text-right text-xs tabular-nums @5xl:table-cell">
          {story.score ?? <span className="text-muted-foreground">—</span>}
        </TableCell>

        <TableCell className="hidden text-right text-xs tabular-nums @5xl:table-cell">
          {story.comments ?? <span className="text-muted-foreground">—</span>}
        </TableCell>

        <TableCell
          className="text-muted-foreground hidden text-right text-xs whitespace-nowrap @2xl:table-cell"
          title={fmt.stamp(story.publishedAt)}
        >
          {fmt.age(story.ageHours)}
        </TableCell>

        <TableCell className="py-1 text-right">
          <SummaryTrigger state={summary} label={false} className="px-1.5" />
        </TableCell>

        <TableCell className="py-1 pr-0">
          <StoryActions story={story} />
        </TableCell>
      </TableRow>
    </SummaryPreview>
  );
}
