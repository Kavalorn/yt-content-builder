import { Fragment, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, TrendingUpIcon } from "lucide-react";
import { Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { NewsBoard, NewsStory, SortDir, StorySort } from "@/shared/api";
import {
  isHot,
  paceOf,
  shownSort,
  SORT_WAYS,
  STORY_SORTS,
  storySortDir,
  unitsOf,
  type NewsFilters,
  type StoryOrder,
} from "@/entities/news";
import { SummaryPreview, SummaryTrigger, useStorySummary } from "@/features/story-summary";
import { bySource, SourceButton, SourceGroupTitle, StoryActions, StoryMultiplier } from "./parts";
import { StoryTrailChart, StoryTrailHead } from "./StoryTrail";

/**
 * Щільний список новин — таблицею. Відбори — рядком над нею (`NewsToolbar`),
 * а заголовок стовпця лише шикує: клік — порядок за ним із природного
 * напряму, ще клік — навпаки. Шапка липне під шапкою застосунку: сторінка в
 * п'ятдесят рядків гортається, а заголовки — ні. Таблиця не прокручується
 * вбік: стовпці, що не влізли, ховаються, а їхнє переїжджає другим рядком під
 * заголовок новини.
 *
 * Стовпець «Оцінка» — це кнопки «коротко»: оцінку видно на них.
 */

const COLUMNS = 10;

/** Заголовок, що шикує: стрілка — за ним шикують зараз; при наведенні — що буде після кліку. */
function SortHead({
  sortKey,
  shown,
  onSort,
  label,
  className,
}: {
  sortKey: StorySort;
  shown: StoryOrder;
  onSort: (sort: StorySort, dir: SortDir) => void;
  label?: ReactNode;
  className?: string;
}) {
  const active = shown.sort === sortKey;
  const next: SortDir = active ? (shown.dir === "asc" ? "desc" : "asc") : storySortDir(sortKey);
  const known = STORY_SORTS.find((s) => s.value === sortKey);
  return (
    <TableHead
      className={cn("text-right", className)}
      aria-sort={active ? (shown.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <button
        type="button"
        title={`${known?.label ?? sortKey}: ${known?.hint ?? ""} — ${SORT_WAYS[sortKey][next]}`}
        className={cn(
          "group/head -mx-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 whitespace-nowrap transition-colors",
          "hover:bg-accent hover:text-foreground focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]",
          active && "text-foreground",
        )}
        onClick={() => onSort(sortKey, next)}
      >
        {label ?? known?.label ?? sortKey}
        {active ? (
          shown.dir === "asc" ? (
            <ArrowUpIcon className="text-primary size-3 shrink-0" />
          ) : (
            <ArrowDownIcon className="text-primary size-3 shrink-0" />
          )
        ) : (
          <ArrowUpDownIcon className="size-3 shrink-0 opacity-0 transition-opacity group-hover/head:opacity-60 group-focus-visible/head:opacity-60" />
        )}
      </button>
    </TableHead>
  );
}

export function StoryTable({
  board,
  filters,
  onFilters,
  loading,
  grouped,
  empty,
  onSource,
}: {
  board: NewsBoard | undefined;
  filters: NewsFilters;
  onFilters: (patch: Partial<NewsFilters>) => void;
  loading: boolean;
  /** Розкласти за джерелами із заголовками — коли порядок «за джерелом». */
  grouped: boolean;
  /** Що показати замість рядків, коли новин немає. */
  empty: ReactNode;
  onSource: (sourceId: string) => void;
}) {
  const sorting = {
    shown: shownSort(filters.sort, filters.dir),
    onSort: (sort: StorySort, dir: SortDir) => onFilters({ sort, dir }),
  };
  const stories = board?.stories ?? [];
  const groups = grouped ? bySource(stories) : [{ id: "", title: "", stories }];
  // Принесене останнім обходом — підсвічене. Межі немає (обходів менше двох) — нічого.
  const newSince = board?.sweep.newSince ?? null;
  const sources = board?.sources ?? [];
  const rateable = board?.rateable ?? false;
  const typical = board?.typicalTrail ?? null;

  return (
    <div className="@container">
      <Table scroll={false}>
        <TableHeader className="[&_th]:bg-background [&_th]:sticky [&_th]:top-(--shell-top,0px) [&_th]:z-20 [&_th]:h-10 [&_th]:shadow-[inset_0_-1px_0_var(--border)] [&_tr]:border-b-0">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-full">Новина</TableHead>
            <SortHead {...sorting} sortKey="source" className="hidden text-left @4xl:table-cell" />
            <SortHead {...sorting} sortKey="outlier" label="×" />
            <TableHead className="hidden @2xl:table-cell">
              <StoryTrailHead />
            </TableHead>
            <SortHead {...sorting} sortKey="growth" label="/год" className="hidden @2xl:table-cell" />
            <SortHead {...sorting} sortKey="score" className="hidden @5xl:table-cell" />
            <SortHead {...sorting} sortKey="comments" label="Комент." className="hidden @5xl:table-cell" />
            <SortHead {...sorting} sortKey="fresh" className="hidden @2xl:table-cell" />
            {rateable ? (
              <SortHead {...sorting} sortKey="fit" />
            ) : (
              <TableHead className="text-right">Зміст</TableHead>
            )}
            <TableHead className="w-0 pr-0">
              <span className="sr-only">Дії</span>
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
                  <Row
                    key={story.id}
                    story={story}
                    fresh={newSince !== null && story.firstSeen > newSince}
                    median={sources.find((s) => s.id === story.sourceId)?.median ?? null}
                    typical={typical}
                    onSource={onSource}
                  />
                ))}
              </Fragment>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * Рядок стрічки. `fresh` — новина з останнього обходу: смужка зліва, легке тло
 * й крапка перед назвою. Тихо, щоб не сперечатись із множником за увагу.
 * `median` і `typical` — з чим порівнювати на графіку «Хід»: типовий бал
 * джерела й хід типової історії з головної.
 */
function Row({
  story,
  fresh,
  median,
  typical,
  onSource,
}: {
  story: NewsStory;
  fresh: boolean;
  median: number | null;
  typical: (number | null)[] | null;
  onSource: (sourceId: string) => void;
}) {
  const summary = useStorySummary(story);

  return (
    <SummaryPreview state={summary} side="right">
      <TableRow
        className={cn(story.hidden && "opacity-50", summary.open ? "bg-accent/40" : fresh && "bg-primary/6")}
      >
        {/* `max-w-0` при `w-full` — єдиний спосіб дати клітинці таблиці обрізати
            текст, а не розпирати собою всю таблицю. На вузькій стрічці заголовку
            лишається кілька слів у рядок, тож там він займає два. */}
        <TableCell className={cn("w-full max-w-0 py-1.5", fresh && "shadow-[inset_3px_0_0_var(--primary)]")}>
          <a
            href={story.url}
            target="_blank"
            rel="noreferrer"
            className="block truncate text-sm font-medium hover:underline @max-xl:line-clamp-2 @max-xl:whitespace-normal"
            title={fresh ? `нове з останнього обходу · ${story.title}` : story.title}
          >
            {fresh && <span className="bg-primary mr-1.5 inline-block size-1.5 rounded-full align-middle" aria-label="нове" />}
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

        <TableCell className="hidden py-0.5 @2xl:table-cell">
          <StoryTrailChart story={story} typical={typical} median={median} pace={paceOf(story)} />
        </TableCell>

        <TableCell className="hidden text-right text-xs tabular-nums @2xl:table-cell">
          {story.growth === null ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <span
              className={cn("inline-flex items-center gap-0.5", isHot(story) && "text-primary")}
              title={
                isHot(story)
                  ? story.sourceKind === "hn"
                    ? "розганяється: за останні пів години набирало швидше, ніж у середньому"
                    : "розганяється: між двома останніми обходами набирало швидше, ніж у середньому"
                  : story.sourceKind === "hn"
                    ? "балів за годину — за останні пів години"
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
