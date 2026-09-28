import { Fragment, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, TrendingUpIcon } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { SortDir, TrendChannel, TrendSort, TrendVideo } from "@/shared/api";
import { isAccelerating, SORTS } from "@/entities/trend";
import { Actions, byChannel, ChannelButton, GroupTitle, lengthLabel, Multiplier, Topics, type OnTopic } from "./parts";

/**
 * Щільний список — таблицею.
 *
 * Тут порівнюють числа стовпцями, тож кожне число — у своєму стовпці, а
 * заголовок стовпця сам і є сортуванням: клацнули — відсортувало за ним,
 * клацнули вдруге — перевернуло. Мініатюра лишилась крихітною: упізнати відео
 * вона допомагає, а роздивлятись упаковку — це до сітки.
 *
 * Які стовпці видно, вирішує ширина самої дошки, а не вікна: поруч із дошкою
 * на широкому екрані стоїть колонка новин, і дошка там вужча, ніж на
 * планшеті без неї. Те, що не влізло, переїжджає другим рядком під назву.
 */

/** Стовпці, по яких можна сортувати, — з тими ж підписами, що в перемикачі. */
function SortHead({
  sortKey,
  sort,
  dir,
  onSort,
  className,
  children,
}: {
  sortKey: TrendSort;
  sort: TrendSort;
  dir: SortDir;
  onSort: (key: TrendSort) => void;
  className?: string;
  children: ReactNode;
}) {
  const active = sort === sortKey;
  const hint = SORTS.find((s) => s.value === sortKey);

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

export function TrendTable({
  videos,
  channels,
  grouped,
  sort,
  dir,
  onSort,
  onChannel,
  onTopic,
}: {
  videos: TrendVideo[];
  channels: TrendChannel[];
  /** Розкласти за каналами із заголовками — коли порядок «за каналом». */
  grouped: boolean;
  sort: TrendSort;
  dir: SortDir;
  onSort: (key: TrendSort) => void;
  onChannel: (channelId: string) => void;
  onTopic?: OnTopic;
}) {
  const head = { sort, dir, onSort };
  const groups = grouped ? byChannel(videos) : [{ id: "", title: "", videos }];

  return (
    <div className="@container">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-16 px-1">
              <span className="sr-only">Мініатюра</span>
            </TableHead>
            <TableHead>Відео</TableHead>
            <SortHead sortKey="channel" {...head} className="hidden text-left @2xl:table-cell">
              Канал
            </SortHead>
            <SortHead sortKey="outlier" {...head}>
              ×
            </SortHead>
            <SortHead sortKey="growth" {...head} className="hidden @lg:table-cell">
              /год
            </SortHead>
            <SortHead sortKey="views" {...head} className="hidden @3xl:table-cell">
              Перегляди
            </SortHead>
            <SortHead sortKey="fresh" {...head} className="hidden @3xl:table-cell">
              Дата
            </SortHead>
            <SortHead sortKey="duration" {...head} className="hidden @4xl:table-cell">
              Трив.
            </SortHead>
            <SortHead sortKey="engagement" {...head} className="hidden @5xl:table-cell">
              Лайки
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
                  <TableCell colSpan={10} className="bg-sunken/60 py-1.5">
                    <GroupTitle
                      id={group.id}
                      title={group.title}
                      channels={channels}
                      onChannel={onChannel}
                    />
                  </TableCell>
                </TableRow>
              )}
              {group.videos.map((video) => (
                <Row key={video.id} video={video} onChannel={onChannel} onTopic={onTopic} />
              ))}
            </Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Row({
  video,
  onChannel,
  onTopic,
}: {
  video: TrendVideo;
  onChannel: (channelId: string) => void;
  onTopic?: OnTopic;
}) {
  const length = lengthLabel(video);

  return (
    <TableRow className={cn(video.hidden && "opacity-50")}>
      <TableCell className="w-16 px-1 py-1">
        <a
          href={video.url}
          target="_blank"
          rel="noreferrer"
          tabIndex={-1}
          aria-hidden
          className="bg-muted block aspect-video w-16 overflow-hidden rounded-sm"
        >
          {video.thumb && (
            <img src={video.thumb} alt="" loading="lazy" className="size-full object-cover" />
          )}
        </a>
      </TableCell>

      {/* `max-w-0` при `w-full` — єдиний спосіб дати клітинці таблиці обрізати
          текст, а не розпирати собою всю таблицю. На вузькій дошці назві
          лишається кілька слів у рядок, тож там вона займає два. */}
      <TableCell className="w-full max-w-0 py-1">
        <div className="flex items-center gap-1.5">
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 truncate text-sm font-medium hover:underline @max-xl:line-clamp-2 @max-xl:whitespace-normal"
            title={video.title}
          >
            {video.title}
          </a>
          <Topics video={video} onTopic={onTopic} />
        </div>
        <div className="text-muted-foreground truncate text-xs @3xl:hidden">
          <span className="@2xl:hidden">
            <ChannelButton video={video} onChannel={onChannel} />
            {" · "}
          </span>
          {fmt.age(video.ageHours)} · {fmt.count(video.views)} перегл.
        </div>
      </TableCell>

      {/* Обмеження ширини — на обгортці: на саму клітинку таблиці браузери
          `max-width` не застосовують. */}
      <TableCell className="text-muted-foreground hidden text-xs @2xl:table-cell">
        <div className="max-w-40 truncate">
          <ChannelButton video={video} onChannel={onChannel} />
        </div>
      </TableCell>

      <TableCell className="text-right">
        <Multiplier video={video} />
      </TableCell>

      <TableCell className="hidden text-right text-xs tabular-nums @lg:table-cell">
        {video.growth === null ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <span
            className={cn("inline-flex items-center gap-0.5", isAccelerating(video) && "text-primary")}
            title={
              isAccelerating(video)
                ? "розганяється: між двома останніми обходами набирало швидше, ніж за життя"
                : "переглядів за годину між двома останніми обходами"
            }
          >
            {isAccelerating(video) && <TrendingUpIcon className="size-3" />}
            {fmt.count(Math.round(video.growth))}
          </span>
        )}
      </TableCell>

      <TableCell className="hidden text-right text-xs tabular-nums @3xl:table-cell">
        {fmt.count(video.views)}
      </TableCell>

      <TableCell
        className="text-muted-foreground hidden text-right text-xs @3xl:table-cell"
        title={fmt.stamp(video.publishedAt)}
      >
        {fmt.age(video.ageHours)}
      </TableCell>

      <TableCell className="text-muted-foreground hidden text-right text-xs tabular-nums @4xl:table-cell">
        {length ?? "—"}
      </TableCell>

      <TableCell className="text-muted-foreground hidden text-right text-xs tabular-nums @5xl:table-cell">
        {video.engagement === null ? "—" : fmt.percent(video.engagement)}
      </TableCell>

      <TableCell className="py-1 pr-0">
        <Actions video={video} />
      </TableCell>
    </TableRow>
  );
}
