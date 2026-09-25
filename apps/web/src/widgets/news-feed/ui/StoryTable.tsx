import { Fragment, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, TrendingUpIcon } from "lucide-react";
import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { NewsSource, NewsStory, SortDir, StorySort } from "@/shared/api";
import {
  isHot,
  STATUS_CLASS,
  STATUS_LABEL,
  STATUS_SHORT,
  STORY_SORTS,
  unitsOf,
} from "@/entities/news";
import { SummaryPreview, useStorySummary } from "@/features/story-summary";
import { bySource, SourceButton, SourceGroupTitle, StoryActions, StoryMultiplier } from "./parts";

const STATUS_DOT: Record<NewsStory["status"], string> = {
  open: "bg-success",
  starting: "bg-warning",
  covered: "bg-muted-foreground/40",
};

/**
 * Щільний список новин — таблицею.
 *
 * Перший стовпець — чи вже зняли, як і в звичайному списку: заради цього
 * стрічка й існує. Решта — числа, кожне у своєму стовпці, і заголовок стовпця
 * сам сортує: клацнули — відсортувало, клацнули вдруге — перевернуло.
 *
 * Які стовпці видно, вирішує ширина самої стрічки, а не вікна: поруч із нею
 * стоїть колонка джерел. Те, що не влізло, переїжджає другим рядком під
 * заголовок.
 */

function SortHead({
  sortKey,
  sort,
  dir,
  onSort,
  className,
  children,
}: {
  sortKey: StorySort;
  sort: StorySort;
  dir: SortDir;
  onSort: (key: StorySort) => void;
  className?: string;
  children: ReactNode;
}) {
  const active = sort === sortKey;
  const hint = STORY_SORTS.find((s) => s.value === sortKey);

  return (
    <TableHead
      className={cn("text-right", className)}
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <button
        type="button"
        className={cn(
          "hover:text-foreground inline-flex items-center gap-0.5",
          active && "text-foreground",
        )}
        title={hint ? `${hint.label}: ${hint.hint}` : undefined}
        onClick={() => onSort(sortKey)}
      >
        {children}
        {active &&
          (dir === "asc" ? (
            <ArrowUpIcon className="size-3" />
          ) : (
            <ArrowDownIcon className="size-3" />
          ))}
      </button>
    </TableHead>
  );
}

export function StoryTable({
  stories,
  sources,
  grouped,
  sort,
  dir,
  onSort,
  onSource,
}: {
  stories: NewsStory[];
  sources: NewsSource[];
  /** Розкласти за джерелами із заголовками — коли порядок «за джерелом». */
  grouped: boolean;
  sort: StorySort;
  dir: SortDir;
  onSort: (key: StorySort) => void;
  onSource: (sourceId: string) => void;
}) {
  const head = { sort, dir, onSort };
  const groups = grouped ? bySource(stories) : [{ id: "", title: "", stories }];

  return (
    <div className="@container">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-0 @max-xl:px-1">
              <span className="@max-xl:sr-only">Чи зняли</span>
            </TableHead>
            <TableHead>Новина</TableHead>
            <SortHead sortKey="source" {...head} className="hidden text-left @2xl:table-cell">
              Джерело
            </SortHead>
            <SortHead sortKey="outlier" {...head}>
              ×
            </SortHead>
            <SortHead sortKey="growth" {...head} className="hidden @lg:table-cell">
              /год
            </SortHead>
            <SortHead sortKey="score" {...head} className="hidden @3xl:table-cell">
              Бали
            </SortHead>
            <SortHead sortKey="comments" {...head} className="hidden @3xl:table-cell">
              Комент.
            </SortHead>
            <SortHead sortKey="fresh" {...head} className="hidden @3xl:table-cell">
              Дата
            </SortHead>
            <TableHead className="w-0">
              <span className="sr-only">Дії</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {groups.map((group, i) => (
            <Fragment key={`${group.id}-${i}`}>
              {group.id && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={9} className="bg-sunken/60 py-1.5">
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
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Row({ story, onSource }: { story: NewsStory; onSource: (sourceId: string) => void }) {
  // Хто вже зняв — у підказці до статусу: назва відео й канал. Самі відео
  // лежать у звичайному списку; тут на них місця немає.
  const covered = story.covered.map((v) => `${v.title} — ${v.channelTitle}`).join("\n");
  const status = covered ? `${STATUS_LABEL[story.status]}:\n${covered}` : STATUS_LABEL[story.status];
  const summary = useStorySummary(story);

  return (
    <SummaryPreview state={summary} side="right">
      <TableRow className={cn(story.hidden && "opacity-50", summary.open && "bg-accent/40")}>
        {/* На вузькій стрічці статус — крапкою того ж кольору: слово забрало б
            у заголовка ті кілька літер, які там ще лишаються. */}
        <TableCell className="py-1.5 @max-xl:px-1">
          <Badge
            variant="outline"
            className={cn("px-1.5 py-0 @max-xl:hidden", STATUS_CLASS[story.status])}
            title={status}
          >
            {STATUS_SHORT[story.status]}
          </Badge>
          <span
            className={cn("hidden size-2.5 rounded-full @max-xl:block", STATUS_DOT[story.status])}
            title={status}
            role="img"
            aria-label={STATUS_SHORT[story.status]}
          />
        </TableCell>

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
          <div className="text-muted-foreground truncate text-xs @3xl:hidden">
            <span className="@2xl:hidden">
              <SourceButton story={story} onSource={onSource} />
              {" · "}
            </span>
            {fmt.age(story.ageHours)}
            {story.score !== null && ` · ${story.score} ${unitsOf(story.sourceKind).score}`}
          </div>
        </TableCell>

        {/* Обмеження ширини — на обгортці: на саму клітинку таблиці браузери
            `max-width` не застосовують. */}
        <TableCell className="text-muted-foreground hidden text-xs @2xl:table-cell">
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

        <TableCell className="hidden text-right text-xs tabular-nums @lg:table-cell">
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

        <TableCell className="hidden text-right text-xs tabular-nums @3xl:table-cell">
          {story.score ?? <span className="text-muted-foreground">—</span>}
        </TableCell>

        <TableCell className="hidden text-right text-xs tabular-nums @3xl:table-cell">
          {story.comments ?? <span className="text-muted-foreground">—</span>}
        </TableCell>

        <TableCell
          className="text-muted-foreground hidden text-right text-xs @3xl:table-cell"
          title={fmt.stamp(story.publishedAt)}
        >
          {fmt.age(story.ageHours)}
        </TableCell>

        <TableCell className="py-1 pr-0">
          <StoryActions story={story} summary={summary} />
        </TableCell>
      </TableRow>
    </SummaryPreview>
  );
}
