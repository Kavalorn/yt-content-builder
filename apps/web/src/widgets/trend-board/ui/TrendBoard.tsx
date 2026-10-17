import { Fragment, useRef } from "react";
import Link from "next/link";
import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  LayoutGridIcon,
  ListIcon,
  Rows4Icon,
} from "lucide-react";
import {
  Button,
  InfoTip,
  Note,
  Pager,
  SearchInput,
  SearchMiss,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  ToggleGroup,
  ToggleGroupItem,
} from "@/shared/ui";
import { cn } from "@/shared/lib";
import type { TrendBoard as Board, TrendSort } from "@/shared/api";
import {
  PAGE_SIZE_OPTIONS,
  sortDir,
  SORTS,
  useBoardPrefs,
  VIEWS,
  WINDOWS,
  type TrendFilters,
  type TrendView,
} from "@/entities/trend";
import { byChannel, GroupTitle, type OnTopic } from "./parts";
import { TrendRow } from "./TrendRow";
import { TrendTable } from "./TrendTable";
import { TrendTile } from "./TrendTile";

/**
 * Дошка: що в ніші зайшло краще, ніж зазвичай.
 *
 * Порядок за замовчуванням — «незвичне», і це не одна з рівноправних опцій, а
 * позиція: питання «що зняти» має саме цю відповідь. Решта порядків — для
 * інших питань: найбільший вибух вікна («множник»), що набирає просто зараз,
 * що нового, хто з каналів що зняв.
 *
 * Сортує сервер, а не сторінка: дошка гортається сторінками, і відсортувати
 * лише видиму означало б показати найкраще з двадцяти, а не з усіх.
 */

const VIEW_LABELS: Record<TrendView, { label: string; icon: typeof ListIcon }> = {
  list: { label: "Список", icon: ListIcon },
  dense: { label: "Щільний список", icon: Rows4Icon },
  grid: { label: "Сітка", icon: LayoutGridIcon },
};

/** Radix не приймає порожнього значення пункту, тож «усі канали» — окреме слово. */
const ALL = "all";

const GRID = "grid gap-3 sm:grid-cols-2 xl:grid-cols-3";

export function TrendBoard({
  board,
  filters,
  onFilters,
  loading,
  updating = false,
  onTopic,
}: {
  board: Board | undefined;
  filters: TrendFilters;
  onFilters: (patch: Partial<TrendFilters>) => void;
  loading: boolean;
  /** Клік по позначці теми на відео — показати її інтерес. */
  onTopic?: OnTopic;
  /** На екрані ще попередня добірка, нова вже їде — список на мить тьмяніє. */
  updating?: boolean;
}) {
  const top = useRef<HTMLDivElement>(null);
  const setPerPage = useBoardPrefs((s) => s.setPerPage);
  const stored = useBoardPrefs((s) => s.view);
  const setView = useBoardPrefs((s) => s.setView);
  // Запис у браузері міг лишитись від старішої версії — показуємо те, що знаємо.
  const view: TrendView = VIEWS.includes(stored) ? stored : "list";

  const sort = filters.sort ?? "heat";
  const dir = filters.dir ?? sortDir(sort);
  // Групи — лише на свіжих даних: поки на екрані ще попередній порядок, різати
  // його на групи за каналом означало б показати випадкові шматки з
  // повторюваними заголовками.
  const grouped = sort === "channel" && !updating;

  /*
   * Після «далі» чи кліку по каналу людина стоїть унизу — там, де щойно
   * натиснула, — а нова добірка починається вгорі. Без цього виглядає так,
   * ніби нічого не сталося: під курсором кінець уже іншого списку.
   */
  const jump = (patch: Partial<TrendFilters>) => {
    onFilters(patch);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onChannel = (channelId: string) => jump({ channelId });

  /** Новий порядок — з його природного напряму; той самий удруге — навпаки. */
  const onSort = (key: TrendSort) =>
    key === sort
      ? onFilters({ dir: dir === "asc" ? "desc" : "asc" })
      : onFilters({ sort: key, dir: sortDir(key) });

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1">
          <Select value={sort} onValueChange={(key) => onSort(key as TrendSort)}>
            <SelectTrigger size="sm" className="w-36" aria-label="Порядок">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            className="px-2"
            title={dir === "desc" ? "за спаданням — перевернути" : "за зростанням — перевернути"}
            aria-label={dir === "desc" ? "за спаданням" : "за зростанням"}
            onClick={() => onFilters({ dir: dir === "asc" ? "desc" : "asc" })}
          >
            {dir === "desc" ? <ArrowDownWideNarrowIcon /> : <ArrowUpNarrowWideIcon />}
          </Button>
          <InfoTip label="Як сортується">
            <ul>
              {SORTS.map((s) => (
                <li key={s.value}>
                  <b className="font-medium">{s.label}</b> — {s.hint}
                </li>
              ))}
            </ul>
            <p>Невідоме — множник без бази, швидкість до другого обходу — завжди в кінці.</p>
          </InfoTip>
        </span>

        <Segmented
          value={String(filters.days ?? board?.window.days ?? 14)}
          options={WINDOWS}
          onChange={(days) => onFilters({ days: Number(days) })}
        />

        {board && board.channels.length > 1 && (
          <Select
            value={filters.channelId ?? ALL}
            onValueChange={(id) => onFilters({ channelId: id === ALL ? null : id })}
          >
            <SelectTrigger
              size="sm"
              className="w-40"
              aria-label="Канал"
              title={board.channels.find((c) => c.id === filters.channelId)?.title}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Усі канали</SelectItem>
              {board.channels.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <div className="ml-auto flex items-center gap-2">
          <SearchInput
            value={filters.q ?? ""}
            onChange={(q) => onFilters({ q })}
            count={updating ? undefined : board?.page.total}
            placeholder="пошук відео"
            aria-label="Пошук відео"
          />
          <ToggleGroup
            type="single"
            size="sm"
            value={view}
            onValueChange={(next) => next && setView(next as TrendView)}
            aria-label="Вигляд"
          >
            {VIEWS.map((v) => {
              const { label, icon: Icon } = VIEW_LABELS[v];
              return (
                <ToggleGroupItem key={v} value={v} aria-label={label} title={label}>
                  <Icon />
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </div>
      </div>

      <div className={cn("transition-opacity", updating && "opacity-60")} aria-busy={updating}>
        {loading && !board ? (
          <Loading view={view} />
        ) : !board || board.videos.length === 0 ? (
          <Empty board={board} filters={filters} onFilters={onFilters} />
        ) : view === "dense" ? (
          <TrendTable
            videos={board.videos}
            channels={board.channels}
            grouped={grouped}
            sort={sort}
            dir={dir}
            onSort={onSort}
            onChannel={onChannel}
            onTopic={onTopic}
          />
        ) : (
          <Cards board={board} view={view} grouped={grouped} onChannel={onChannel} onTopic={onTopic} />
        )}
      </div>

      {board && (
        <Pager
          offset={board.page.offset}
          limit={board.page.limit}
          total={board.page.total}
          sizes={PAGE_SIZE_OPTIONS}
          onChange={(offset) => jump({ offset })}
          onLimit={(size) => {
            // Двадцять третє відео при десяти на сторінці й при п'ятдесяти
            // лежить у різних місцях — тож із розміром міняється й сторінка.
            setPerPage(size);
            jump({ offset: 0 });
          }}
        />
      )}

      {board && board.counts.hidden > 0 && (
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground justify-self-start text-xs"
          onClick={() => onFilters({ withHidden: !filters.withHidden })}
        >
          {filters.withHidden
            ? "сховати прибрані"
            : `прибрано з дошки: ${board.counts.hidden} — показати`}
        </button>
      )}
    </div>
  );
}

/**
 * Список або сітка — з заголовками каналів, коли порядок «за каналом».
 *
 * Без заголовків порядок за каналом виглядав би як випадковий: межу між двома
 * каналами видно лише по дрібному підпису під назвою.
 */
function Cards({
  board,
  view,
  grouped,
  onChannel,
  onTopic,
}: {
  board: Board;
  view: "list" | "grid";
  grouped: boolean;
  onChannel: (channelId: string) => void;
  onTopic?: OnTopic;
}) {
  const Item = view === "grid" ? TrendTile : TrendRow;
  const layout = view === "grid" ? GRID : "grid gap-2";
  const groups = grouped
    ? byChannel(board.videos)
    : [{ id: "", title: "", videos: board.videos }];

  return (
    <div className={layout}>
      {groups.map((group, i) => (
        <Fragment key={`${group.id}-${i}`}>
          {group.id && (
            <GroupTitle
              id={group.id}
              title={group.title}
              channels={board.channels}
              onChannel={onChannel}
              className="col-span-full pt-1"
            />
          )}
          {group.videos.map((video) => (
            <Item key={video.id} video={video} onChannel={onChannel} onTopic={onTopic} />
          ))}
        </Fragment>
      ))}
    </div>
  );
}

function Loading({ view }: { view: TrendView }) {
  if (view === "grid") {
    return (
      <div className={GRID}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-24 sm:h-60" />
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      {Array.from({ length: view === "dense" ? 8 : 4 }, (_, i) => (
        <Skeleton key={i} className={view === "dense" ? "h-10" : "h-24"} />
      ))}
    </div>
  );
}

/**
 * Порожньо буває з трьох різних причин, і сказати треба саме ту.
 *
 * «Нічого не знайшлось» на порожньому списку каналів — це відповідь не на те
 * питання, яке людина насправді поставила.
 */
function Empty({
  board,
  filters,
  onFilters,
}: {
  board: Board | undefined;
  filters: TrendFilters;
  onFilters: (patch: Partial<TrendFilters>) => void;
}) {
  if (!board) return <Note>дошка не читається</Note>;

  if (board.channels.length === 0) {
    return (
      <Note className="flex flex-wrap items-center gap-x-1">
        Список каналів порожній —
        <Link href="/trends/sources" className="text-primary hover:underline">
          знайти канали ніші
        </Link>
        <InfoTip>Пошук словами коштує одну одиницю квоти на всю видачу.</InfoTip>
      </Note>
    );
  }

  if (!board.sweep.last) {
    return <Note>Канали є, обходу ще не було. Натисніть «Оновити».</Note>;
  }

  const q = filters.q?.trim();
  if (q) {
    const allTime = (filters.days ?? board.window.days) === 0;
    return <SearchMiss q={q} onAllTime={allTime ? undefined : () => onFilters({ days: 0 })} />;
  }

  return (
    <Note className="flex flex-wrap items-center gap-x-1">
      Нічого немає — спробуйте ширше вікно або всі канали
      {board.counts.noBase > 0 && (
        <InfoTip>
          {board.counts.noBase} відео чекають, поки в їхніх каналів набереться база для порівняння.
        </InfoTip>
      )}
    </Note>
  );
}
