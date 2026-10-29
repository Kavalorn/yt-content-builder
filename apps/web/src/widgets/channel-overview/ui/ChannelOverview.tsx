"use client";

import { useState } from "react";
import type { AnalyticsBoard } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  InfoTip,
  Note,
  SeriesChart,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import {
  deltaOf,
  KpiTile,
  metricOf,
  metricsFor,
  moneyNote,
  prevLabel,
  pointLabel,
  pointOf,
  prevName,
  rangeName,
  seriesValues,
  type MetricKey,
} from "@/entities/analytics";

/**
 * Канал за проміжок: шість чисел (вісім — із доходом) і як кожне складалось по днях.
 *
 * Плитки — стан, графік — рух, і потрібні обидва: «4 200 переглядів» не каже,
 * добре це чи погано, а крива без числа не має масштабу. Натиснута плитка
 * показує свій ряд на графіку — поруч із попереднім проміжком тієї ж довжини,
 * сірим: так видно не лише «більше чи менше», а й коли саме розійшлось.
 *
 * Трикутники на осі — виходи відео: сплеск над трикутником пояснює сам себе.
 */
export function ChannelOverview({ board }: { board: AnalyticsBoard }) {
  const [selected, setSelected] = useState<MetricKey>("views");
  const [table, setTable] = useState(false);
  const { range, totals, prevTotals, series, prevSeries, deep, bucket } = board;

  if (!range || !totals) return <LiveOnly board={board} />;

  const metrics = metricsFor(totals);
  // Дохід зник (згоду перепідключили без грошей) — графік не має лишитись на порожньому показнику.
  const metric = metrics.find((m) => m.key === selected) ?? metricOf("views");
  const comparable = prevSeries.length === series.length && prevSeries.length > 0;
  const current = seriesValues(metric, series);
  const before = comparable ? seriesValues(metric, prevSeries) : [];
  const reachMissing = deep.reach.state !== "ok";

  const index = new Map(series.map((p, i) => [p.day, i]));
  const markers = board.uploads.flatMap((u) => {
    const i = index.get(pointOf(u.day, bucket));
    return i === undefined ? [] : [{ index: i, label: u.title }];
  });

  return (
    <section className="grid gap-3">
      <div className="text-muted-foreground flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
        <span className="text-foreground text-sm font-medium">{rangeName(range)}</span>
        {range.prev ? <span>зміни — {prevName(range)}</span> : <span>порівнювати нема з чим</span>}
        <Live board={board} />
      </div>

      <div
        className={cn(
          "grid grid-cols-2 gap-2.5",
          metrics.length > 6 ? "md:grid-cols-4 xl:grid-cols-8" : "md:grid-cols-3 xl:grid-cols-6",
        )}
      >
        {metrics.map((m) => {
          const value = m.total(totals);
          const delta = deltaOf(m, range, totals, prevTotals);
          const partial = m.reach && totals.reachDays > 0 && totals.reachDays < range.days;
          return (
            <KpiTile
              key={m.key}
              label={m.label}
              hint={m.hint}
              value={value === null ? "—" : m.format(value)}
              delta={delta}
              note={
                m.reach && value === null
                  ? reachMissing
                    ? "звіт про покази ще готується"
                    : "немає даних"
                  : partial
                    ? `звіт є лише за ${totals.reachDays} дн.`
                    : m.reach && !delta && range.prev
                      ? "раніше звіту ще не було"
                      : m.key === "duration" && totals.avgViewPct !== null
                        ? `${fmt.percent(totals.avgViewPct)} відео`
                        : m.key === "subs"
                          ? `+${fmt.whole(totals.subsGained)} / −${fmt.whole(totals.subsLost)}`
                          : m.money
                            ? moneyNote(m.key, totals)
                            : undefined
              }
              trend={seriesValues(m, series)}
              selected={m.key === selected}
              onSelect={() => setSelected(m.key)}
            />
          );
        })}
      </div>

      <div className="bg-card grid gap-3 rounded-lg border p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-sm font-medium">
            {metric.label}
            {metric.cumulative
              ? " — накопичено від початку проміжку"
              : bucket === "month"
                ? " — по місяцях"
                : " — по днях"}
          </h3>
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground ml-auto text-xs transition-colors"
            onClick={() => setTable(!table)}
          >
            {table ? "графіком" : "таблицею"}
          </button>
        </div>

        {metric.reach && reachMissing && current.every((v) => v === null) ? (
          <Note className="text-xs">{deep.reach.note ?? "звіту про покази ще немає"}</Note>
        ) : table ? (
          <DailyTable board={board} values={current} before={before} format={metric.format} />
        ) : (
          <SeriesChart
            count={series.length}
            xLabel={(i) =>
              comparable
                ? `${pointLabel(series[i]!.day, bucket)} · тоді ${pointLabel(prevSeries[i]!.day, bucket)}`
                : pointLabel(series[i]!.day, bucket, true)
            }
            axisLabel={(i) => pointLabel(series[i]!.day, bucket)}
            series={[
              { key: "now", label: "цей проміжок", values: current, tone: "accent", area: true },
              ...(comparable
                ? [{ key: "prev", label: prevLabel(range), values: before, tone: "muted" as const }]
                : []),
            ]}
            markers={markers}
            format={metric.format}
            axisFormat={metric.axis}
            ariaLabel={`${metric.label}, ${rangeName(range)}`}
          />
        )}
      </div>
    </section>
  );
}

/** Лічильники просто зараз — те, чого аналітика з її відставанням ще не знає. */
function Live({ board }: { board: AnalyticsBoard }) {
  const { live, sweep } = board;
  if (!sweep.at) return null;
  return (
    <span className="ml-auto" title="у дужках — зміна за добу">
      зараз: {live.subs === null ? "підписники приховані" : `${fmt.whole(live.subs)} підписників`}
      {live.subsDay !== null && live.subsDay !== 0 ? ` (${fmt.delta(live.subsDay)})` : ""}
      {" · "}
      {fmt.whole(live.views)} переглядів
      {live.viewsDay !== null && live.viewsDay !== 0 ? ` (${fmt.delta(live.viewsDay)})` : ""}
    </span>
  );
}

/** Та сама крива числами — для тих, кому точне число важливіше за форму. */
function DailyTable({
  board,
  values,
  before,
  format,
}: {
  board: AnalyticsBoard;
  values: (number | null)[];
  before: (number | null)[];
  format: (v: number) => string;
}) {
  const rows = board.series.map((p, i) => ({ day: p.day, value: values[i] ?? null, prev: before[i] ?? null }));
  return (
    <div className="max-h-80 overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{board.bucket === "month" ? "Місяць" : "День"}</TableHead>
            <TableHead className="text-right">Значення</TableHead>
            {before.length > 0 && <TableHead className="text-right">Тоді</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...rows].reverse().map((r) => (
            <TableRow key={r.day}>
              <TableCell>{pointLabel(r.day, board.bucket, true)}</TableCell>
              <TableCell className="text-right tabular-nums">{r.value === null ? "—" : format(r.value)}</TableCell>
              {before.length > 0 && (
                <TableCell className="text-muted-foreground text-right tabular-nums">
                  {r.prev === null ? "—" : format(r.prev)}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * Поки аналітики немає — лічильники й крива наших щоденних знімків.
 *
 * YouTube Data API віддає лише «скільки зараз», тож історія тут — те, що
 * обхід записував день за днем. У перший день кривої немає, і це сказано
 * словами, а не порожнім прямокутником.
 */
function LiveOnly({ board }: { board: AnalyticsBoard }) {
  const { live, history, sweep } = board;
  if (!sweep.at) return null;

  const thin = history.length < 2;
  const day = (i: number) => fmt.dayLabel(history[i]!.day, true);

  return (
    <section className="grid gap-3">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <KpiTile
          label="Підписники"
          value={live.subs === null ? "приховані" : fmt.whole(live.subs)}
          note={live.subsDay === null ? "порівняти ще нема з чим" : `${fmt.delta(live.subsDay)} за добу`}
        />
        <KpiTile
          label="Переглядів усього"
          value={fmt.whole(live.views)}
          note={live.viewsDay === null ? "порівняти ще нема з чим" : `${fmt.delta(live.viewsDay)} за добу`}
        />
        <KpiTile
          label="Відео на каналі"
          value={fmt.whole(live.videos)}
          note={board.pace !== null ? `типове бере ${fmt.whole(board.pace)} переглядів за добу` : undefined}
        />
      </div>

      {thin ? (
        <Note className="flex items-center gap-1 text-xs">
          Крива почнеться завтра
          <InfoTip>
            Лічильники YouTube кажуть лише «скільки зараз», тож без аналітики історія складається з
            наших щоденних знімків. Сьогодні знімок перший.
          </InfoTip>
        </Note>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {(
            [
              ["Підписники", history.map((h) => h.subs)],
              ["Перегляди каналу", history.map((h) => h.views)],
            ] as const
          ).map(([title, values]) => (
            <div key={title} className={cn("bg-card grid gap-2 rounded-lg border p-4")}>
              <h3 className="text-sm font-medium">{title}</h3>
              <SeriesChart
                count={history.length}
                xLabel={day}
                axisLabel={(i) => fmt.dayLabel(history[i]!.day)}
                series={[{ key: "v", label: title, values: [...values], tone: "accent", area: true }]}
                format={fmt.whole}
                axisFormat={fmt.count}
                zero={false}
                height={160}
                ariaLabel={`${title} за знімками`}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
