"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/shared/lib";

/**
 * Графік рядів по однаковій осі X.
 *
 * Один компонент на всі криві сторінки аналітики — день каналу з попереднім
 * проміжком, старт відео зі смугою типового, утримання з розділами, — бо
 * читаються вони однаково, і вчитись читати кожну окремо людині ні до чого.
 *
 * ОДНА ВІСЬ Y. Два показники різного масштабу на спільному полотні вимагали б
 * двох осей, а їх вирівнювання нічим не обґрунтоване — така пара малює
 * зв'язок, якого в даних немає. Тому ряди тут завжди одного виміру: цей
 * проміжок і попередній, це відео й типове.
 *
 * Головний ряд — кольором, решта — сірим: око має знати, куди дивитись. Сітка
 * — суцільні волосини на крок тьмяніші за тло: пунктир читався б як прогноз.
 *
 * Бібліотеки тут немає навмисно: крива, сітка й підказка — пара сотень рядків
 * SVG, а найлегша з готових важить більше, ніж уся сторінка.
 */

export type ChartSeries = {
  key: string;
  label: string;
  values: (number | null)[];
  /** `accent` — головний ряд; `muted` — для порівняння: сірий і тонший. */
  tone: "accent" | "muted";
  /** Заливка під лінією — легка, лише щоб ряд читався площею. */
  area?: boolean;
  /**
   * Свій колір — для рядів, рівноправних між собою: кілька тем на одному
   * полотні. Тоді головного немає, і кожен ряд несе колір своєї сутності.
   */
  color?: string;
};

/** Смуга між двома межами — «звичайний» діапазон. */
export type ChartBand = { label: string; lower: (number | null)[]; upper: (number | null)[] };

/** Мітка на осі X: вихід відео. */
export type ChartMarker = { index: number; label: string; href?: string };

/** Вертикальна межа: початок розділу відео. */
export type ChartGuide = { index: number; label: string };

const PAD = { top: 10, right: 12, bottom: 10, left: 48 };

/** Місце праворуч під підписи кінців ліній. */
const LABEL_ROOM = 104;
/** Два підписи ближче за це злипаються в один. */
const LABEL_GAP = 12;

/** Колір ряду: свій — стилем, інакше класом тону. */
const stroke = (s: ChartSeries) =>
  s.color
    ? { style: { stroke: s.color } }
    : { className: s.tone === "muted" ? "stroke-muted-foreground/70" : "stroke-primary" };
const fill = (s: ChartSeries, strong = true) =>
  s.color
    ? { style: { fill: s.color, fillOpacity: strong ? 1 : 0.1 } }
    : { className: s.tone === "muted" ? (strong ? "fill-muted-foreground/70" : "fill-muted-foreground/10") : strong ? "fill-primary" : "fill-primary/10" };
const swatch = (s: ChartSeries) =>
  s.color
    ? { style: { backgroundColor: s.color } }
    : { className: s.tone === "accent" ? "bg-primary" : "bg-muted-foreground/70" };

/**
 * Підписи кінців ліній — розсунуті по вертикалі, щоб не лягали один на один.
 *
 * Лінії тем часто сходяться на кінці, і підписи на їхніх точних висотах
 * злипались би в нечитабельну купу. Порядок зверху вниз лишається тим самим,
 * що й у ліній, — зсувається лише відстань.
 */
function spread(labels: { y: number }[], top: number, bottom: number): number[] {
  const order = labels.map((l, i) => ({ y: l.y, i })).sort((a, b) => a.y - b.y);
  const ys = order.map((o) => Math.max(top, o.y));
  for (let k = 1; k < ys.length; k += 1) ys[k] = Math.max(ys[k]!, ys[k - 1]! + LABEL_GAP);
  const over = (ys.at(-1) ?? 0) - bottom;
  if (over > 0) for (let k = 0; k < ys.length; k += 1) ys[k] = Math.max(top, ys[k]! - over);
  const out: number[] = [];
  order.forEach((o, k) => (out[o.i] = ys[k]!));
  return out;
}

/**
 * Кругле число для кроку осі.
 *
 * Без цього на осі стоять «17 384» і «34 768» — числа, які ніхто не читає. Око
 * ловить порядок величини, і саме його дає крок 1, 2 або 5 на потрібному
 * порядку.
 */
export function niceStep(span: number): number {
  if (!(span > 0)) return 1;
  const order = 10 ** Math.floor(Math.log10(span));
  const rest = span / order;
  return (rest <= 1 ? 1 : rest <= 2 ? 2 : rest <= 5 ? 5 : 10) * order;
}

/** Суцільні шматки ряду: дірка рве й лінію — інакше намалюємо дні, яких не бачили. */
function runs(values: (number | null)[]): { i: number; v: number }[][] {
  const out: { i: number; v: number }[][] = [];
  let run: { i: number; v: number }[] = [];
  values.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) {
      if (run.length) out.push(run);
      run = [];
    } else run.push({ i, v });
  });
  if (run.length) out.push(run);
  return out;
}

function useWidth() {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry?.contentRect.width ?? 0)));
    if (host.current) watch.observe(host.current);
    return () => watch.disconnect();
  }, []);
  return { host, width };
}

export function SeriesChart({
  count,
  xLabel,
  axisLabel = xLabel,
  series,
  band,
  markers = [],
  guides = [],
  format,
  axisFormat = format,
  zero = true,
  height = 220,
  endLabels = false,
  ariaLabel,
  className,
}: {
  /** Скільки точок по осі X. */
  count: number;
  /** Підпис точки для підказки: «12 вер.», «день 3», «2:15». */
  xLabel: (i: number) => string;
  /** Коротший підпис для осі. */
  axisLabel?: (i: number) => string;
  series: ChartSeries[];
  band?: ChartBand;
  markers?: ChartMarker[];
  guides?: ChartGuide[];
  format: (v: number) => string;
  axisFormat?: (v: number) => string;
  /**
   * Вісь від нуля. Для потоків — переглядів за день — лише так: інакше тихий
   * день виглядає провалом. Для накопиченого — підписників усього — ні:
   * тисяча двісті проти тисячі двохсот сорока на осі від нуля дають рівну лінію.
   */
  zero?: boolean;
  height?: number;
  /** Підписати кожну лінію на її кінці — для кількох рівноправних рядів. */
  endLabels?: boolean;
  ariaLabel: string;
  className?: string;
}) {
  const { host, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const [pointer, setPointer] = useState<number>(0);

  const plotH = height - PAD.top - PAD.bottom;
  const all = [
    ...series.flatMap((s) => s.values),
    ...(band ? [...band.lower, ...band.upper] : []),
  ].filter((v): v is number => v !== null && Number.isFinite(v));

  const legend = series.length > 1 || band !== undefined;

  // Полотна ще немає або малювати нема чого — місце тримає та сама обгортка,
  // і вимірюється саме вона: інакше спостерігач лишився б на зниклому елементі.
  if (width === 0 || count === 0 || all.length === 0) {
    return (
      <div ref={host} className={cn("grid gap-2", className)}>
        <div style={{ height }} />
      </div>
    );
  }

  const top = Math.max(...all);
  const bottom = zero ? Math.min(0, ...all) : Math.min(...all);
  const step = niceStep((top - bottom || Math.abs(top) || 1) / 4);
  const floor = zero && bottom >= 0 ? 0 : Math.floor(bottom / step) * step;
  const ceil = Math.max(floor + step, Math.ceil(top / step) * step);
  const ticks: number[] = [];
  for (let k = 0; floor + k * step <= ceil + step / 2; k += 1) ticks.push(floor + k * step);

  const right = endLabels ? LABEL_ROOM : PAD.right;
  const plotW = Math.max(1, width - PAD.left - right);
  const x = (i: number) => PAD.left + (count === 1 ? plotW / 2 : (i / (count - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - ((v - floor) / (ceil - floor)) * plotH;
  const base = PAD.top + plotH;

  const accent = series.find((s) => s.tone === "accent");
  const lastIndex = accent ? accent.values.reduce<number>((best, v, i) => (v !== null ? i : best), -1) : -1;

  // Кінці ліній з підписами: точка там, де ряд закінчився, підпис — поруч, розсунутий.
  const ends = endLabels
    ? series.flatMap((s) => {
        const i = s.values.reduce<number>((best, v, k) => (v !== null && Number.isFinite(v) ? k : best), -1);
        return i < 0 ? [] : [{ s, i, y: y(s.values[i]!) }];
      })
    : [];
  const endYs = spread(ends, PAD.top + 4, base - 2);

  /** Найближча точка під курсором: ряд рівномірний, тож це проста пропорція. */
  function aim(clientX: number, left: number) {
    const at = clientX - left;
    setPointer(at);
    const i = Math.round(((at - PAD.left) / plotW) * (count - 1));
    setHover(Math.min(count - 1, Math.max(0, i)));
  }

  /** Стрілками — так само, як мишею: підказка не має бути лише для миші. */
  function onKey(e: KeyboardEvent) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = Math.min(count - 1, Math.max(0, (hover ?? lastIndex) + (e.key === "ArrowRight" ? 1 : -1)));
      setHover(next);
      setPointer(x(next));
    } else if (e.key === "Escape") setHover(null);
  }

  // Підписи осі X — рівним кроком, стільки, скільки влазить: приблизно по одному
  // на 90 пікселів. Останній — завжди, але не впритул до попереднього: два
  // підписи поруч злипаються в один нечитабельний.
  const xStep = Math.max(1, Math.ceil((count - 1) / Math.max(1, Math.floor(plotW / 90))));
  const xTicks: number[] = [];
  for (let i = 0; i < count; i += xStep) xTicks.push(i);
  if (count > 1 && xTicks.at(-1) !== count - 1) {
    if (count - 1 - xTicks.at(-1)! < xStep * 0.6) xTicks.pop();
    xTicks.push(count - 1);
  }

  const markersAt = (i: number) => markers.filter((m) => m.index === i);
  const guideAt = (i: number) => {
    let found: ChartGuide | null = null;
    for (const g of guides) if (g.index <= i) found = g;
    return found;
  };

  const shown = hover;
  const tooltipLeft = pointer > width / 2;

  return (
    <div ref={host} className={cn("grid gap-2", className)}>
      {legend && (
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn("inline-block h-0.5 w-3.5 rounded-full", swatch(s).className)}
                style={swatch(s).style}
              />
              {s.label}
            </span>
          ))}
          {band && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="bg-muted-foreground/25 inline-block h-2.5 w-3.5 rounded-sm" />
              {band.label}
            </span>
          )}
        </div>
      )}

      <div className="relative">
        <svg
          width={width}
          height={height}
          className="focus-visible:ring-ring/50 touch-none rounded-sm outline-none focus-visible:ring-2"
          tabIndex={0}
          role="img"
          aria-label={ariaLabel}
          onPointerMove={(e) => aim(e.clientX, e.currentTarget.getBoundingClientRect().left)}
          onPointerLeave={() => setHover(null)}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
        >
          {ticks.map((t) => (
            <line
              key={t}
              x1={PAD.left}
              x2={width - right}
              y1={y(t)}
              y2={y(t)}
              className="stroke-border/70"
              strokeWidth={1}
            />
          ))}

          {guides.map((g) => (
            <line
              key={`g${g.index}`}
              x1={x(g.index)}
              x2={x(g.index)}
              y1={PAD.top}
              y2={base}
              className="stroke-border"
              strokeWidth={1}
            />
          ))}

          {band &&
            runs(band.upper.map((u, i) => (u !== null && band.lower[i] !== null ? u : null))).map((run) => {
              const upper = run.map((p) => `${x(p.i)},${y(p.v)}`);
              const lower = [...run].reverse().map((p) => `${x(p.i)},${y(band.lower[p.i]!)}`);
              return (
                <polygon
                  key={`b${run[0]!.i}`}
                  points={[...upper, ...lower].join(" ")}
                  className="fill-muted-foreground/15"
                />
              );
            })}

          {/* Сірі ряди — під головним, щоб не перекреслювали його. */}
          {[...series]
            .sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "muted" ? -1 : 1))
            .map((s) =>
              runs(s.values).map((run) => {
                const line = run.map((p, n) => `${n === 0 ? "M" : "L"}${x(p.i)} ${y(p.v)}`).join(" ");
                const key = `${s.key}-${run[0]!.i}`;
                const muted = s.tone === "muted";
                if (run.length === 1) {
                  return <circle key={key} cx={x(run[0]!.i)} cy={y(run[0]!.v)} r={2.5} {...fill(s)} />;
                }
                return (
                  <g key={key}>
                    {s.area && (
                      <path
                        d={`${line} L${x(run.at(-1)!.i)} ${base} L${x(run[0]!.i)} ${base} Z`}
                        {...fill(s, false)}
                      />
                    )}
                    <path
                      d={line}
                      {...stroke(s)}
                      strokeWidth={muted ? 1.5 : 2}
                      fill="none"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </g>
                );
              }),
            )}

          {shown !== null && (
            <line
              x1={x(shown)}
              x2={x(shown)}
              y1={PAD.top}
              y2={base}
              className="stroke-foreground/30"
              strokeWidth={1}
            />
          )}

          {/* Кінцева точка головного ряду — кільцем кольору картки, щоб читалась поверх лінії. */}
          {!endLabels && accent && lastIndex >= 0 && shown === null && (
            <circle
              cx={x(lastIndex)}
              cy={y(accent.values[lastIndex]!)}
              r={4}
              className="fill-primary stroke-card"
              strokeWidth={2}
            />
          )}

          {shown !== null &&
            series.map((s) => {
              const v = s.values[shown];
              if (v === null || v === undefined) return null;
              return (
                <circle
                  key={`h${s.key}`}
                  cx={x(shown)}
                  cy={y(v)}
                  r={4}
                  className={cn("stroke-card", !s.color && (s.tone === "accent" ? "fill-primary" : "fill-muted-foreground"))}
                  style={s.color ? { fill: s.color } : undefined}
                  strokeWidth={2}
                />
              );
            })}

          {/* Підпис — кольором тексту, а не ряду: колір несе точка поруч. */}
          {ends.map((e, k) => (
            <g key={`e${e.s.key}`}>
              <circle
                cx={x(e.i)}
                cy={e.y}
                r={3.5}
                className={cn("stroke-card", fill(e.s).className)}
                style={fill(e.s).style}
                strokeWidth={1.5}
              />
              <text x={x(e.i) + 8} y={endYs[k]} dy="0.32em" className="fill-foreground text-[10px]">
                {e.s.label.length > 15 ? `${e.s.label.slice(0, 14)}…` : e.s.label}
              </text>
            </g>
          ))}

          {/* Виходи відео — на осі, трикутником: точка на кривій переплуталась би з даними. */}
          {markers.map((m) => (
            <path
              key={`m${m.index}-${m.label}`}
              d={`M${x(m.index) - 4.5} ${base + 1} L${x(m.index) + 4.5} ${base + 1} L${x(m.index)} ${base - 6} Z`}
              className={cn("fill-foreground/70 stroke-card", shown === m.index && "fill-primary")}
              strokeWidth={1.5}
            />
          ))}
        </svg>

        {/* Вісь Y — підписи кругли́ми числами поверх лівого поля. */}
        <div className="pointer-events-none absolute inset-y-0 left-0" style={{ width: PAD.left - 6 }}>
          {ticks.map((t) => (
            <span
              key={t}
              className="text-muted-foreground absolute right-0 -translate-y-1/2 text-[10px] tabular-nums"
              style={{ top: y(t) }}
            >
              {axisFormat(t)}
            </span>
          ))}
        </div>

        {shown !== null && (
          <div
            className="bg-popover text-popover-foreground pointer-events-none absolute top-1 z-10 grid max-w-64 gap-1 rounded-md border px-2.5 py-1.5 text-xs shadow-md"
            style={tooltipLeft ? { right: Math.max(4, width - pointer + 12) } : { left: Math.min(width - 160, pointer + 12) }}
          >
            <span className="text-muted-foreground">{xLabel(shown)}</span>
            {series.map((s) => {
              const v = s.values[shown];
              return (
                <span key={s.key} className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={cn("inline-block h-0.5 w-3 shrink-0 rounded-full", swatch(s).className)}
                    style={swatch(s).style}
                  />
                  <b className="font-medium tabular-nums">{v === null || v === undefined ? "—" : format(v)}</b>
                  {legend && <span className="text-muted-foreground truncate">{s.label}</span>}
                </span>
              );
            })}
            {band && band.lower[shown] !== null && band.upper[shown] !== null && (
              <span className="text-muted-foreground">
                {band.label}: {format(band.lower[shown]!)} – {format(band.upper[shown]!)}
              </span>
            )}
            {guideAt(shown) && <span className="text-muted-foreground truncate">розділ: {guideAt(shown)!.label}</span>}
            {markersAt(shown).map((m) => (
              <span key={m.label} className="truncate">
                ▲ {m.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="text-muted-foreground relative h-3.5 text-[10px] tabular-nums" style={{ marginLeft: 0 }}>
        {xTicks.map((i, k) => (
          <span
            key={`${i}-${k}`}
            className={cn(
              "absolute whitespace-nowrap",
              k === 0 ? "" : k === xTicks.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
            )}
            style={{ left: x(i) }}
          >
            {axisLabel(i)}
          </span>
        ))}
      </div>
    </div>
  );
}
