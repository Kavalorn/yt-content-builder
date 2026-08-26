import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { Note, Segmented, Skeleton } from "@/shared/ui";
import type { TrendBoard as Board, TrendSort } from "@/shared/api";
import {
  PAGE_SIZE_OPTIONS,
  SORTS,
  useBoardPrefs,
  WINDOWS,
  type TrendFilters,
} from "@/entities/trend";
import { Pager } from "./Pager";
import { TrendCard } from "./TrendCard";

/**
 * Дошка: що в ніші зайшло краще, ніж зазвичай.
 *
 * Порядок за замовчуванням — «незвичне», і це не одна з рівноправних опцій, а
 * позиція. Решта сортувань відповідають на інші питання, корисні, але вужчі:
 * «перегляди» покажуть найбільші канали, «свіже» — просто хронологію. Питання
 * «що зняти» має рівно одну відповідь із цих чотирьох.
 */

const SHORTS: { value: "none" | "all" | "only"; label: string }[] = [
  { value: "none", label: "без шортсів" },
  { value: "all", label: "усе" },
  { value: "only", label: "тільки шортси" },
];

export function TrendBoard({
  board,
  filters,
  onFilters,
  loading,
}: {
  board: Board | undefined;
  filters: TrendFilters;
  onFilters: (patch: Partial<TrendFilters>) => void;
  loading: boolean;
}) {
  const top = useRef<HTMLDivElement>(null);
  const perPage = useBoardPrefs((s) => s.perPage);
  const setPerPage = useBoardPrefs((s) => s.setPerPage);

  /*
   * Після «далі» людина стоїть унизу — там, де щойно натиснула, — а нова
   * сторінка починається вгорі. Без цього гортання виглядає так, ніби нічого
   * не сталося: під кнопкою кінець уже іншого списку.
   */
  const goto = (offset: number) => {
    onFilters({ offset });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="grid gap-3">
      {/* Якір для гортання. Відступ — на висоту липкої шапки. */}
      <div ref={top} className="scroll-mt-24" />

      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          value={filters.sort ?? "heat"}
          options={SORTS.map((s) => ({ value: s.value, label: s.label }))}
          onChange={(sort: TrendSort) => onFilters({ sort })}
        />
        <Segmented
          value={String(filters.days ?? board?.window.days ?? 14)}
          options={WINDOWS}
          onChange={(days) => onFilters({ days: Number(days) })}
        />
        <Segmented
          value={filters.shorts ?? "none"}
          options={SHORTS}
          onChange={(shorts) => onFilters({ shorts })}
        />

        {filters.channelId && (
          <button
            type="button"
            className="text-primary text-xs hover:underline"
            onClick={() => onFilters({ channelId: null })}
          >
            показати всі канали
          </button>
        )}

        {/*
         * Розмір сторінки стоїть із фільтрами, хоч фільтром і не є: рука тягнеться
         * сюди, бо тут вирішується, що саме буде видно. Скидання на першу сторінку
         * тут обов'язкове — двадцять третій рядок при десяти на сторінці й при
         * п'ятдесяти лежить у різних місцях.
         */}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-muted-foreground text-xs">на сторінці</span>
          <Segmented
            value={String(perPage)}
            options={PAGE_SIZE_OPTIONS}
            onChange={(size) => {
              setPerPage(Number(size));
              onFilters({ offset: 0 });
            }}
          />
        </div>
      </div>

      <Note className="text-xs">{SORTS.find((s) => s.value === (filters.sort ?? "heat"))?.hint}</Note>

      {loading && !board ? (
        <div className="grid gap-2">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : !board || board.videos.length === 0 ? (
        <Empty board={board} />
      ) : (
        <div className="grid gap-2">
          {board.videos.map((video) => (
            <TrendCard key={video.id} video={video} />
          ))}
        </div>
      )}

      {board && (
        <Pager
          offset={board.page.offset}
          limit={board.page.limit}
          total={board.page.total}
          onChange={goto}
        />
      )}

      {board && board.counts.hidden > 0 && !filters.withHidden && (
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground text-left text-xs"
          onClick={() => onFilters({ withHidden: true })}
        >
          прибрано з дошки: {board.counts.hidden} — показати
        </button>
      )}
    </div>
  );
}

/**
 * Порожньо буває з трьох різних причин, і сказати треба саме ту.
 *
 * «Нічого не знайшлось» на порожньому списку каналів — це відповідь не на те
 * питання, яке людина насправді поставила.
 */
function Empty({ board }: { board: Board | undefined }) {
  if (!board) return <Note>дошка не читається</Note>;

  if (board.channels.length === 0) {
    return (
      <Note>
        Список каналів порожній — порівнювати нема з чим.{" "}
        <Link to="/trends/sources" className="text-primary hover:underline">
          Знайти канали ніші
        </Link>
        : пошук словами коштує одну одиницю квоти на всю видачу.
      </Note>
    );
  }

  if (!board.sweep.last) {
    return <Note>Канали є, обходу ще не було. Натисніть «Обійти зараз».</Note>;
  }

  return (
    <Note>
      За обраними умовами нічого немає. Спробуйте ширше вікно або ввімкніть шортси.
      {board.counts.noBase > 0 &&
        ` ${board.counts.noBase} відео чекають, поки в їхніх каналів набереться база для порівняння.`}
    </Note>
  );
}
