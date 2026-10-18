import { useRef } from "react";
import { ErrorNote, InfoTip, Note, Pager, Progress, SearchMiss } from "@/shared/ui";
import { cn, fmt, useNow } from "@/shared/lib";
import type { NewsBoard as Board } from "@/shared/api";
import {
  NEWS_PAGE_OPTIONS,
  newsQuery,
  shownSort,
  useNewsPrefs,
  useSweepNews,
  type NewsFilters,
} from "@/entities/news";
import { SummarizeAllButton, SummarizeAllError } from "@/features/story-summary";
import { NewsToolbar } from "./NewsToolbar";
import { StoryTable } from "./StoryTable";

/**
 * Стрічка джерел — рядок відборів (`NewsToolbar`: пошук, джерело, вікно,
 * оцінка) і таблиця, яка шикує кліком по заголовку (`StoryTable`).
 *
 * Звичайного списку великими картками більше немає: новина — це заголовок і
 * кілька чисел, і таблиця показує їх щільніше й порівнянніше. Тут лишилось
 * те, що до самих рядків не належить: хід обходу, сторінки, прибране.
 */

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
  /** На екрані ще попередня добірка, нова вже їде — рядки на мить тьмяніють. */
  updating?: boolean;
}) {
  const top = useRef<HTMLDivElement>(null);
  const sweep = useSweepNews();
  const state = board?.sweep;
  const now = useNow(Boolean(state?.running || state?.nextAt), state?.running ? 1000 : 30_000);
  const percent = state?.total ? Math.round((state.done / state.total) * 100) : 0;

  // Групи — лише на свіжих даних і лише в порядку за джерелом: поки на екрані ще
  // попередній порядок, різати його на групи за джерелом означало б показати
  // випадкові шматки з повторюваними заголовками.
  const grouped = shownSort(filters.sort, filters.dir).sort === "source" && !updating;

  // Клік по джерелу чи «далі» внизу стрічки лишає людину внизу вже іншого
  // списку — повертаємо на його початок.
  const jump = (patch: Partial<NewsFilters>) => {
    onFilters(patch);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const setPerPage = useNewsPrefs((s) => s.setPerPage);

  // Сторінка, яку бачить людина: поки вона та сама, черга змістів добирає з неї новини, що зайшли.
  const scope = board && !updating ? newsQuery({ ...filters, limit: board.page.limit }) : null;
  // Обхід, запущений щойно, стрічка покаже за секунду — іконка й смуга не чекають.
  const sweeping = Boolean(state?.running) || sweep.isPending;
  const sweepable = !sweeping;

  return (
    <div ref={top} className="grid scroll-mt-[calc(var(--shell-top,0px)+1rem)] gap-3">
      <NewsToolbar
        board={board}
        filters={filters}
        onFilters={onFilters}
        updating={updating}
        sweeping={sweeping}
        onSweep={sweepable ? () => sweep.mutate() : undefined}
        summarizeAll={
          board &&
          board.stories.length > 0 && (
            <SummarizeAllButton stories={board.stories} rateable={board.rateable} scope={scope} className="px-1.5" />
          )
        }
      />

      {sweeping && (
        <>
          <Progress value={percent} className="h-1.5" />
          <Note className="text-xs">
            {state?.running
              ? `читаю ${state.source ?? "джерела"} — ${state.done} з ${state.total}`
              : "читаю джерела…"}
          </Note>
        </>
      )}

      <ErrorNote error={sweep.error} />
      <SummarizeAllError />

      {/* Тьмяніють лише рядки: заголовки лишаються яскравими й живими. */}
      <div className={cn("transition-opacity", updating && "[&_tbody]:opacity-60")} aria-busy={updating}>
        <StoryTable
          board={board}
          filters={filters}
          onFilters={onFilters}
          loading={loading}
          grouped={grouped}
          empty={
            <Empty
              board={board}
              filters={filters}
              onFilters={onFilters}
              onSweep={sweepable ? () => sweep.mutate() : undefined}
            />
          }
          onSource={(sourceId) => jump({ sourceId })}
        />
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

/** Порожньо тут означає різне: джерел немає, усі вимкнені чи обходу ще не було. */
function Empty({
  board,
  filters,
  onFilters,
  onSweep,
}: {
  board: Board | undefined;
  filters: NewsFilters;
  onFilters: (patch: Partial<NewsFilters>) => void;
  /** Немає, поки обхід уже йде. */
  onSweep?: () => void;
}) {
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
    return (
      <Note className="flex flex-wrap items-center gap-x-2">
        Джерела є, обходу ще не було
        {onSweep && (
          <button type="button" className="text-primary hover:underline" onClick={onSweep}>
            перечитати
          </button>
        )}
      </Note>
    );
  }

  if (filters.onlyNew) {
    return (
      <Note className="flex flex-wrap items-center gap-x-2">
        Нового з останнього обходу немає
        <button type="button" className="text-primary hover:underline" onClick={() => onFilters({ onlyNew: undefined })}>
          показати все
        </button>
      </Note>
    );
  }

  const q = filters.q?.trim();
  if (q) {
    const allTime = (filters.days ?? board.window.days) === 0;
    return <SearchMiss q={q} onAllTime={allTime ? undefined : () => onFilters({ days: 0 })} />;
  }

  // Відбори стоять у шапці, тож і зняти їх — одним кліком тут, а не шукаючи, котрий звузив.
  if (filters.sourceId || (filters.fit !== undefined && filters.fit !== null)) {
    return (
      <Note className="flex flex-wrap items-center gap-x-2">
        Нічого з такими відборами
        <button
          type="button"
          className="text-primary hover:underline"
          onClick={() => onFilters({ sourceId: null, fit: null })}
        >
          зняти відбори
        </button>
      </Note>
    );
  }

  return <Note>Нічого немає</Note>;
}
