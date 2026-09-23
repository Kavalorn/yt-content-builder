import { RefreshCwIcon } from "lucide-react";
import { Button, ErrorNote, Note, Progress, Segmented, Skeleton } from "@/shared/ui";
import { cn, fmt, useNow } from "@/shared/lib";
import type { NewsBoard as Board, CoverageStatus, StorySort } from "@/shared/api";
import {
  NEWS_WINDOWS,
  STATUS_FILTERS,
  STORY_SORTS,
  useSweepNews,
  type NewsFilters,
} from "@/entities/news";
import { StoryCard } from "./StoryCard";

/**
 * Стрічка джерел: те, про що ще ніхто не зняв.
 *
 * Типовий фільтр — «вільні», і це позиція, а не зручність. Уся стрічка
 * будувалась заради одного питання, і показувати за замовчуванням усе підряд
 * означало б утопити відповідь у переказі сьогоднішнього Hacker News, який і
 * так відкритий у сусідній вкладці.
 */
export function NewsFeed({
  board,
  filters,
  onFilters,
  loading,
}: {
  board: Board | undefined;
  filters: NewsFilters;
  onFilters: (patch: Partial<NewsFilters>) => void;
  loading: boolean;
}) {
  const sweep = useSweepNews();
  const state = board?.sweep;
  const now = useNow(Boolean(state?.running || state?.nextAt), state?.running ? 1000 : 30_000);

  const percent = state?.total ? Math.round((state.done / state.total) * 100) : 0;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          value={filters.status ?? "open"}
          options={STATUS_FILTERS}
          onChange={(status: CoverageStatus | "all") => onFilters({ status })}
        />
        <Segmented
          value={filters.sort ?? "heat"}
          options={STORY_SORTS.map((s) => ({ value: s.value, label: s.label }))}
          onChange={(sort: StorySort) => onFilters({ sort })}
        />
        <Segmented
          value={String(filters.days ?? board?.window.days ?? 7)}
          options={NEWS_WINDOWS}
          onChange={(days) => onFilters({ days: Number(days) })}
        />

        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          disabled={state?.running || sweep.isPending}
          title="перечитати джерела — квоти YouTube не витрачає"
          onClick={() => sweep.mutate()}
        >
          <RefreshCwIcon className={cn(state?.running && "animate-spin")} />
          Перечитати
        </Button>
      </div>

      <Note className="text-xs">
        {STORY_SORTS.find((s) => s.value === (filters.sort ?? "heat"))?.hint}
      </Note>

      {state?.running && (
        <>
          <Progress value={percent} className="h-1.5" />
          <Note className="text-xs">
            читаю {state.source ?? "джерела"} — {state.done} з {state.total}
          </Note>
        </>
      )}

      <ErrorNote error={sweep.error} />

      {loading && !board ? (
        <div className="grid gap-2">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : !board || board.stories.length === 0 ? (
        <Empty board={board} filters={filters} />
      ) : (
        <div className="grid gap-2">
          {board.stories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </div>
      )}

      {board && state && (
        <Note className="text-xs">
          {state.last?.finished_at
            ? `Останній обхід ${fmt.stamp(state.last.finished_at)}: ${state.last.sources} джерел, ${state.last.stories} матеріалів, ${state.last.fresh} нових.`
            : "Обходу ще не було."}
          {state.nextAt !== null &&
            state.nextAt > now &&
            ` Наступний через ${fmt.span((state.nextAt - now) / 1000)}.`}{" "}
          Квоти YouTube це не витрачає — джерела не належать Google.
        </Note>
      )}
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
    return <Note>У цього каналу ще немає джерел — додайте стрічку або стандартні праворуч.</Note>;
  }

  if (board.sources.filter((s) => s.enabled).length === 0) {
    return <Note>Усі джерела вимкнені — увімкніть хоча б одне праворуч.</Note>;
  }

  if (!board.sweep.last) {
    return <Note>Джерела є, обходу ще не було. Натисніть «Перечитати».</Note>;
  }

  return (
    <Note>
      За обраними умовами нічого немає.
      {filters.status === "open" &&
        board.counts.covered > 0 &&
        ` Зайнятих тем: ${board.counts.covered} — вони сховані фільтром.`}
    </Note>
  );
}
