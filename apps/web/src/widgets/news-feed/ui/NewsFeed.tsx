import { Fragment, useRef } from "react";
import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  ListIcon,
  RefreshCwIcon,
  Rows4Icon,
} from "lucide-react";
import {
  Button,
  ErrorNote,
  InfoTip,
  Note,
  Pager,
  Progress,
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
import { cn, fmt, useNow } from "@/shared/lib";
import type { NewsBoard as Board, CoverageStatus, StorySort } from "@/shared/api";
import {
  NEWS_PAGE_OPTIONS,
  NEWS_VIEWS,
  NEWS_WINDOWS,
  STATUS_FILTERS,
  STORY_SORTS,
  storySortDir,
  useNewsPrefs,
  useSweepNews,
  type NewsFilters,
  type NewsView,
} from "@/entities/news";
import { bySource, SourceGroupTitle } from "./parts";
import { StoryCard } from "./StoryCard";
import { StoryTable } from "./StoryTable";

/**
 * Стрічка джерел: те, про що ще ніхто не зняв.
 *
 * Типовий фільтр — «вільні», і це позиція, а не зручність. Уся стрічка
 * будувалась заради одного питання, і показувати за замовчуванням усе підряд
 * означало б утопити відповідь у переказі сьогоднішнього Hacker News, який і
 * так відкритий у сусідній вкладці.
 *
 * Керування те саме, що й на дошці трендів: порядок із напрямом, фільтр за
 * джерелом, два види — список і щільний список. Сітки немає: вона існує заради
 * мініатюр, а в новин їх немає.
 */

const VIEW_LABELS: Record<NewsView, { label: string; icon: typeof ListIcon }> = {
  list: { label: "Список", icon: ListIcon },
  dense: { label: "Щільний список", icon: Rows4Icon },
};

/** Radix не приймає порожнього значення пункту, тож «усі джерела» — окреме слово. */
const ALL = "all";

export function NewsFeed({
  board,
  filters,
  onFilters,
  loading,
  updating = false,
}: {
  board: Board | undefined;
  filters: NewsFilters;
  onFilters: (patch: Partial<NewsFilters>) => void;
  loading: boolean;
  /** На екрані ще попередня добірка, нова вже їде — список на мить тьмяніє. */
  updating?: boolean;
}) {
  const top = useRef<HTMLDivElement>(null);
  const sweep = useSweepNews();
  const state = board?.sweep;
  const now = useNow(Boolean(state?.running || state?.nextAt), state?.running ? 1000 : 30_000);
  const percent = state?.total ? Math.round((state.done / state.total) * 100) : 0;

  const stored = useNewsPrefs((s) => s.view);
  const setView = useNewsPrefs((s) => s.setView);
  // Запис у браузері міг лишитись від старішої версії — показуємо те, що знаємо.
  const view: NewsView = NEWS_VIEWS.includes(stored) ? stored : "list";

  const sort = filters.sort ?? "heat";
  const dir = filters.dir ?? storySortDir(sort);
  // Групи — лише на свіжих даних: поки на екрані ще попередній порядок, різати
  // його на групи за джерелом означало б показати випадкові шматки з
  // повторюваними заголовками.
  const grouped = sort === "source" && !updating;

  /** Новий порядок — з його природного напряму; той самий удруге — навпаки. */
  const onSort = (key: StorySort) =>
    key === sort
      ? onFilters({ dir: dir === "asc" ? "desc" : "asc" })
      : onFilters({ sort: key, dir: storySortDir(key) });

  // Клік по джерелу чи «далі» внизу стрічки лишає людину внизу вже іншого
  // списку — повертаємо на його початок.
  const jump = (patch: Partial<NewsFilters>) => {
    onFilters(patch);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const onSource = (sourceId: string) => jump({ sourceId });
  const setPerPage = useNewsPrefs((s) => s.setPerPage);

  return (
    <div className="grid gap-3">
      {/* Якір для повернення вгору. Відступ — на висоту липкої шапки. */}
      <div ref={top} className="scroll-mt-24" />

      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          value={filters.status ?? "open"}
          options={STATUS_FILTERS}
          onChange={(status: CoverageStatus | "all") => onFilters({ status })}
        />

        <span className="flex items-center gap-1">
          <Select value={sort} onValueChange={(key) => onSort(key as StorySort)}>
            <SelectTrigger size="sm" className="w-36" aria-label="Порядок">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STORY_SORTS.map((s) => (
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
              {STORY_SORTS.map((s) => (
                <li key={s.value}>
                  <b className="font-medium">{s.label}</b> — {s.hint}
                </li>
              ))}
            </ul>
            <p>Без балів (звичайний RSS) і без другого обходу — завжди в кінці.</p>
            <p>
              GitHub міряється зірками, а множник там — із темпу: зірок за добу життя
              репозиторію проти типового.
            </p>
          </InfoTip>
        </span>

        <Segmented
          value={String(filters.days ?? board?.window.days ?? 7)}
          options={NEWS_WINDOWS}
          onChange={(days) => onFilters({ days: Number(days) })}
        />

        {board && board.sources.length > 1 && (
          <Select
            value={filters.sourceId ?? ALL}
            onValueChange={(id) => onFilters({ sourceId: id === ALL ? null : id })}
          >
            <SelectTrigger size="sm" className="w-44" aria-label="Джерело">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Усі джерела</SelectItem>
              {board.sources.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <div className="ml-auto flex items-center gap-2">
          <ToggleGroup
            type="single"
            size="sm"
            value={view}
            onValueChange={(next) => next && setView(next as NewsView)}
            aria-label="Вигляд"
          >
            {NEWS_VIEWS.map((v) => {
              const { label, icon: Icon } = VIEW_LABELS[v];
              return (
                <ToggleGroupItem key={v} value={v} aria-label={label} title={label}>
                  <Icon />
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>

          <Button
            size="sm"
            variant="outline"
            disabled={state?.running || sweep.isPending}
            title="перечитати джерела — квоти YouTube не витрачає"
            onClick={() => sweep.mutate()}
          >
            <RefreshCwIcon className={cn(state?.running && "animate-spin")} />
            Перечитати
          </Button>
        </div>
      </div>

      {state?.running && (
        <>
          <Progress value={percent} className="h-1.5" />
          <Note className="text-xs">
            читаю {state.source ?? "джерела"} — {state.done} з {state.total}
          </Note>
        </>
      )}

      <ErrorNote error={sweep.error} />

      <div className={cn("transition-opacity", updating && "opacity-60")} aria-busy={updating}>
        {loading && !board ? (
          <div className="grid gap-2">
            {Array.from({ length: view === "dense" ? 8 : 3 }, (_, i) => (
              <Skeleton key={i} className={view === "dense" ? "h-10" : "h-28"} />
            ))}
          </div>
        ) : !board || board.stories.length === 0 ? (
          <Empty board={board} filters={filters} />
        ) : view === "dense" ? (
          <StoryTable
            stories={board.stories}
            sources={board.sources}
            grouped={grouped}
            sort={sort}
            dir={dir}
            onSort={onSort}
            onSource={onSource}
          />
        ) : (
          <Cards board={board} grouped={grouped} onSource={onSource} />
        )}
      </div>

      {board && (
        <Pager
          offset={board.page.offset}
          limit={board.page.limit}
          total={board.page.total}
          sizes={NEWS_PAGE_OPTIONS}
          onChange={(offset) => jump({ offset })}
          onLimit={(size) => {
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
            : `прибрано зі стрічки: ${board.counts.hidden} — показати`}
        </button>
      )}

      {board && state && (
        <Note className="flex flex-wrap items-center gap-x-1 text-xs">
          {state.last?.finished_at
            ? `обхід ${fmt.stamp(state.last.finished_at)} · джерел ${state.last.sources} · нових ${state.last.fresh} з ${state.last.stories}`
            : "обходу ще не було"}
          {state.nextAt !== null &&
            state.nextAt > now &&
            ` · наступний через ${fmt.span((state.nextAt - now) / 1000)}`}
          <InfoTip>Квоти YouTube це не витрачає — джерела не належать Google.</InfoTip>
        </Note>
      )}
    </div>
  );
}

/** Звичайний список — з заголовками джерел, коли порядок «за джерелом». */
function Cards({
  board,
  grouped,
  onSource,
}: {
  board: Board;
  grouped: boolean;
  onSource: (sourceId: string) => void;
}) {
  const groups = grouped
    ? bySource(board.stories)
    : [{ id: "", title: "", stories: board.stories }];

  return (
    <div className="grid gap-2">
      {groups.map((group, i) => (
        <Fragment key={`${group.id}-${i}`}>
          {group.id && (
            <SourceGroupTitle
              id={group.id}
              title={group.title}
              sources={board.sources}
              onSource={onSource}
              className="pt-1"
            />
          )}
          {group.stories.map((story) => (
            <StoryCard key={story.id} story={story} onSource={onSource} />
          ))}
        </Fragment>
      ))}
    </div>
  );
}

/**
 * Порожньо тут означає різне, і найважливіший випадок — не «нічого немає».
 *
 * Стрічка без каналів ніші фізично не може сказати, чи зняли про тему відео:
 * порівнювати нема з чим, і всі новини виявляються «вільними». Це не помилка,
 * але й не правда, тож сказати про це треба вголос.
 */
function Empty({ board, filters }: { board: Board | undefined; filters: NewsFilters }) {
  if (!board) return <Note>стрічка не читається</Note>;

  // Джерела в кожного каналу свої, і в нового їх немає зовсім — це не те саме,
  // що вимкнені.
  if (board.sources.length === 0) {
    return <Note>Джерел ще немає — додайте їх праворуч</Note>;
  }

  if (board.sources.filter((s) => s.enabled).length === 0) {
    return <Note>Усі джерела вимкнені — увімкніть хоча б одне праворуч.</Note>;
  }

  if (!board.sweep.last) {
    return <Note>Джерела є, обходу ще не було. Натисніть «Перечитати».</Note>;
  }

  return (
    <Note>
      Нічого немає
      {filters.status === "open" &&
        board.counts.covered > 0 &&
        ` · зайняті теми (${board.counts.covered}) сховані фільтром`}
    </Note>
  );
}
