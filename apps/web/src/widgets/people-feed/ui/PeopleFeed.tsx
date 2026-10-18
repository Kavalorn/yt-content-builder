import { useRef } from "react";
import { ArrowDownIcon, ArrowUpIcon, ListIcon, RefreshCwIcon, Rows4Icon, TimerIcon, XIcon } from "lucide-react";
import {
  Button,
  ErrorNote,
  InfoTip,
  Note,
  OnlyNewToggle,
  Pager,
  Progress,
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
import { cn, fmt, useNow } from "@/shared/lib";
import { PEOPLE_SWEEP_MINUTES, type PeopleBoard } from "@/shared/api";
import {
  isCustomPeopleSort,
  PEOPLE_PAGE_OPTIONS,
  PEOPLE_SORT_WAYS,
  PEOPLE_SORTS,
  PEOPLE_VIEWS,
  PEOPLE_WINDOWS,
  shownPeopleSort,
  sweepEveryLabel,
  usePeoplePrefs,
  useSetPeopleSweep,
  useSweepPeople,
  type PeopleFilters,
  type PeopleView,
} from "@/entities/people";
import { PeopleTable } from "./PeopleTable";
import { PostCard } from "./PostCard";

/** Radix не приймає порожнього значення пункту. */
const ALL = "all";

const VIEW_LABELS: Record<PeopleView, { label: string; icon: typeof ListIcon }> = {
  cards: { label: "Картки", icon: ListIcon },
  table: { label: "Таблиця", icon: Rows4Icon },
};

/**
 * Стрічка людей: відбори рядком угорі, пости — картками чи таблицею, сторінки
 * внизу. Так само, як у «Статтях»: порядок ставлять кліком по заголовку
 * таблиці, і він лишається й у картках; не за замовчуванням (свіжі першими) —
 * на панелі значок, яким його скидають.
 */
export function PeopleFeed({
  board,
  filters,
  onFilters,
  loading,
  updating = false,
}: {
  board: PeopleBoard | undefined;
  filters: PeopleFilters;
  onFilters: (patch: Partial<PeopleFilters>) => void;
  loading: boolean;
  updating?: boolean;
}) {
  const top = useRef<HTMLDivElement>(null);
  const sweep = useSweepPeople();
  const setEvery = useSetPeopleSweep();
  const state = board?.sweep;
  // Таймер із конфігу може бути й не з переліку — тоді він теж у списку, щоб було видно, що стоїть.
  const everyOptions: readonly number[] =
    state && !(PEOPLE_SWEEP_MINUTES as readonly number[]).includes(state.every)
      ? [...PEOPLE_SWEEP_MINUTES, state.every].sort((a, b) => a - b)
      : PEOPLE_SWEEP_MINUTES;
  const now = useNow(true, state?.running ? 1000 : 30_000);
  const percent = state?.total ? Math.round((state.done / state.total) * 100) : 0;
  const setPerPage = usePeoplePrefs((s) => s.setPerPage);
  const stored = usePeoplePrefs((s) => s.view);
  const setView = usePeoplePrefs((s) => s.setView);
  const view: PeopleView = PEOPLE_VIEWS.includes(stored) ? stored : "cards";
  // Обхід, запущений щойно, стрічка покаже за секунду — іконка й смуга не чекають.
  const sweeping = Boolean(state?.running) || sweep.isPending;
  const sweepable = !sweeping;
  const days = String(filters.days ?? board?.window.days ?? 14);
  const shown = shownPeopleSort(filters.sort, filters.dir);
  const sortLabel = PEOPLE_SORTS.find((s) => s.value === shown.sort)?.label ?? shown.sort;

  const jump = (patch: Partial<PeopleFilters>) => {
    onFilters(patch);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div ref={top} className="grid scroll-mt-[calc(var(--shell-top,0px)+1rem)] gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={filters.q ?? ""}
          onChange={(q) => onFilters({ q })}
          count={filters.q?.trim() ? board?.page.total : undefined}
          placeholder="пошук у постах"
        />
        <Select value={filters.accountId ?? ALL} onValueChange={(v) => onFilters({ accountId: v === ALL ? null : v })}>
          <SelectTrigger className="h-8 w-44 text-xs" aria-label="Людина">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>усі люди</SelectItem>
            {board?.accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Segmented value={days} options={PEOPLE_WINDOWS} onChange={(v) => onFilters({ days: Number(v) })} />
        <OnlyNewToggle
          on={Boolean(filters.onlyNew)}
          count={board?.counts.new ?? 0}
          available={board?.sweep.newSince != null}
          onChange={(on) => onFilters({ onlyNew: on || undefined })}
        />

        {isCustomPeopleSort(shown) && (
          <button
            type="button"
            className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium"
            title={`${PEOPLE_SORT_WAYS[shown.sort][shown.dir]} — повернути «новіші спершу»`}
            onClick={() => onFilters({ sort: undefined, dir: undefined })}
          >
            {sortLabel}
            {shown.dir === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />}
            <XIcon className="size-3" />
          </button>
        )}

        <div className="ml-auto flex items-center gap-1">
          <ToggleGroup
            type="single"
            size="sm"
            value={view}
            onValueChange={(next) => next && setView(next as PeopleView)}
            aria-label="Вигляд"
          >
            {PEOPLE_VIEWS.map((v) => {
              const { label, icon: Icon } = VIEW_LABELS[v];
              return (
                <ToggleGroupItem key={v} value={v} aria-label={label} title={label}>
                  <Icon />
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
          {state && (
            <Select
              value={String(state.every)}
              onValueChange={(v) => setEvery.mutate(Number(v))}
              disabled={setEvery.isPending}
            >
              <SelectTrigger
                className="h-8 w-auto gap-1 px-2 text-xs"
                aria-label="Таймер обходу"
                title="як часто перечитувати профілі"
              >
                <TimerIcon className="size-3.5" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {everyOptions.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {sweepEveryLabel(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="px-2"
            disabled={!sweepable}
            title="перечитати профілі"
            aria-label="Перечитати"
            onClick={() => sweep.mutate()}
          >
            <RefreshCwIcon className={cn(sweeping && "animate-spin")} />
          </Button>
        </div>
      </div>

      {sweeping && (
        <>
          <Progress value={percent} className="h-1.5" />
          <Note className="text-xs">
            {state?.running
              ? `читаю ${state.account ?? "профілі"} — ${state.done} з ${state.total}`
              : "читаю профілі…"}
          </Note>
        </>
      )}

      <ErrorNote error={sweep.error} />
      <ErrorNote error={setEvery.error} />

      {view === "table" ? (
        // Тьмяніють лише рядки: заголовки лишаються яскравими й живими.
        <div className={cn("transition-opacity", updating && "[&_tbody]:opacity-60")} aria-busy={updating}>
          <PeopleTable
            board={board}
            shown={shown}
            onSort={(sort, dir) => onFilters({ sort, dir })}
            loading={loading}
            now={now}
            empty={<Empty board={board} filters={filters} onFilters={onFilters} onSweep={sweepable ? () => sweep.mutate() : undefined} />}
            onAccount={(accountId) => jump({ accountId })}
          />
        </div>
      ) : (
        <div className={cn("grid gap-1.5 transition-opacity", updating && "opacity-60")} aria-busy={updating}>
          {loading && !board ? (
            Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)
          ) : board && board.posts.length > 0 ? (
            board.posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                account={board.accounts.find((a) => a.id === post.accountId)}
                fresh={board.sweep.newSince !== null && post.firstSeen > board.sweep.newSince}
                now={now}
                onAccount={(accountId) => jump({ accountId })}
              />
            ))
          ) : (
            <Empty board={board} filters={filters} onFilters={onFilters} onSweep={sweepable ? () => sweep.mutate() : undefined} />
          )}
        </div>
      )}

      {board && (
        <Pager
          offset={board.page.offset}
          limit={board.page.limit}
          total={board.page.total}
          sizes={PEOPLE_PAGE_OPTIONS}
          onChange={(offset) => jump({ offset })}
          onLimit={(size) => {
            setPerPage(size);
            jump({ offset: 0 });
          }}
        />
      )}

      {board && state && (
        <Note className="flex flex-wrap items-center gap-x-1 text-xs">
          {state.last?.finished_at
            ? `обхід ${fmt.stamp(state.last.finished_at)} · людей ${state.last.accounts} · нових ${state.last.fresh} з ${state.last.posts}`
            : "обходу ще не було"}
          {/* Без обходу сервер ставить «зараз» — «через 0 с» нічого не каже. */}
          {state.nextAt !== null &&
            state.nextAt - now >= 60_000 &&
            ` · наступний через ${fmt.span((state.nextAt - now) / 1000)}`}
          <InfoTip>
            <p>Профілі X читаються без входу: сторінка профілю віддає п'ять останніх власних постів, без відповідей і репостів.</p>
            <p>
              Обхід — за таймером біля кнопки «перечитати», у кожного каналу свій. Пропуск можливий лише в того, хто
              напише понад п'ять постів між обходами.
            </p>
            <p>Частіше ніж раз на 10 хвилин не можна: X бачить усі запити з однієї адреси.</p>
          </InfoTip>
        </Note>
      )}
    </div>
  );
}

/** Порожньо тут означає різне: людей немає, усі вимкнені, обходу не було чи відбір завузький. */
function Empty({
  board,
  filters,
  onFilters,
  onSweep,
}: {
  board: PeopleBoard | undefined;
  filters: PeopleFilters;
  onFilters: (patch: Partial<PeopleFilters>) => void;
  onSweep?: () => void;
}) {
  if (!board) return <Note>стрічка не читається</Note>;
  if (board.accounts.length === 0) return <Note>Людей ще немає — додайте праворуч</Note>;
  if (board.accounts.every((a) => !a.enabled)) return <Note>Усі вимкнені — увімкніть когось праворуч</Note>;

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

  if (filters.accountId) {
    return (
      <Note className="flex flex-wrap items-center gap-x-2">
        У цієї людини нічого за це вікно
        <button type="button" className="text-primary hover:underline" onClick={() => onFilters({ accountId: null })}>
          усі люди
        </button>
      </Note>
    );
  }

  return (
    <Note className="flex flex-wrap items-center gap-x-2">
      Нічого за це вікно
      {onSweep && (
        <button type="button" className="text-primary hover:underline" onClick={onSweep}>
          перечитати
        </button>
      )}
    </Note>
  );
}
