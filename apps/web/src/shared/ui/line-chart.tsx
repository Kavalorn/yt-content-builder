"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib";

/**
 * Крива одного ряду.
 *
 * Рядів саме один, і це не спрощення, а правило: два показники різного масштабу
 * — підписники й перегляди — на спільному полотні вимагали б двох вертикальних
 * осей, а їх вирівнювання нічим не обґрунтоване. Така пара малює зв'язок, якого
 * в даних немає. Два окремі полотна поруч кажуть те саме й не брешуть.
 *
 * Бібліотеки тут немає навмисно. Крива, три лінії сітки й підказка — це сотня
 * рядків SVG; найлегша з готових бібліотек важить більше, ніж уся ця сторінка,
 * і тягнеться в кожну збірку заради одного екрана.
 *
 * Полотно вимірюється, а не розтягується. `preserveAspectRatio="none"` дав би
 * ту саму гнучкість одним рядком — і заразом розплющив би кожну точку в еліпс,
 * бо масштаб по осях став би різним.
 */

export type Point = {
  /** Підпис точки — те, що покажуть у підказці. */
  label: string;
  /** `null` — цього дня числа не було: канал ховав лічильник або обхід не дійшов. */
  value: number | null;
};

const H = 160;
const PAD = { top: 10, right: 10, bottom: 10, left: 10 };
const PLOT_H = H - PAD.top - PAD.bottom;

/** Скільки ліній сітки. Три — стеля, підлога й середина: більше стає ґратами. */
const LINES = 2;

/**
 * Кругле число для підпису осі.
 *
 * Без цього на осі стоять «17 384» і «34 768» — числа, які ніхто не читає. Око
 * ловить порядок величини, а не точність, і саме її дає крок у вигляді 1, 2 або
 * 5 на потрібному порядку.
 */
function niceStep(span: number): number {
  if (span <= 0) return 1;
  const order = 10 ** Math.floor(Math.log10(span));
  const rest = span / order;
  return (rest <= 1 ? 1 : rest <= 2 ? 2 : rest <= 5 ? 5 : 10) * order;
}

/** Суцільні шматки ряду. Розрив розриває й лінію — інакше ми намалюємо дні, яких не бачили. */
function runs(points: Point[]): { i: number; v: number }[][] {
  const out: { i: number; v: number }[][] = [];
  let run: { i: number; v: number }[] = [];

  points.forEach((p, i) => {
    if (p.value === null) {
      if (run.length) out.push(run);
      run = [];
    } else {
      run.push({ i, v: p.value });
    }
  });

  if (run.length) out.push(run);
  return out;
}

export function LineChart({
  points,
  format = (n) => String(n),
  className,
}: {
  points: Point[];
  /** Як показувати число — і на осі, і в підказці. */
  format?: (n: number) => string;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry?.contentRect.width ?? 0));
    });
    if (host.current) watch.observe(host.current);
    return () => watch.disconnect();
  }, []);

  const known = points.filter((p): p is Point & { value: number } => p.value !== null);

  // Полотна ще немає або малювати нема чого. Перше буває один кадр після появи,
  // друге — поки історії менше двох днів; в обох випадках місце тримає обгортка.
  if (width === 0 || known.length < 2) {
    return <div ref={host} className={cn("h-40", className)} />;
  }

  const values = known.map((p) => p.value);
  const top = Math.max(...values);
  const bottom = Math.min(...values);

  /*
   * Вісь не від нуля, а від найменшого значення з запасом.
   *
   * Канал, у якого було 1200 підписників, а стало 1240, на осі від нуля дає
   * рівну лінію: увесь рух — три відсотки висоти. Показувати зростання як
   * відсутність зростання — гірша неправда, ніж обрізана вісь, і саме тому
   * обидва кінці осі підписані просто на полотні.
   */
  const span = top - bottom;
  const step = niceStep(span || Math.max(1, top * 0.1));
  const floor = Math.max(0, Math.floor(bottom / step) * step - (span === 0 ? step : 0));
  const ceil = Math.ceil(top / step) * step + (span === 0 ? step : 0);
  const height = Math.max(1, ceil - floor);

  const plotW = Math.max(1, width - PAD.left - PAD.right);
  const x = (i: number) =>
    PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => PAD.top + PLOT_H - ((v - floor) / height) * PLOT_H;

  const lastIndex = points.reduce((best, p, i) => (p.value !== null ? i : best), -1);
  const last = points[lastIndex];

  const ticks: number[] = [];
  for (let i = 0; i <= LINES; i += 1) ticks.push(floor + (height * i) / LINES);

  const shown = hover === null ? null : points[hover];

  /** Найближча точка під курсором. Ряд рівномірний, тож це проста пропорція. */
  function aim(clientX: number) {
    const box = host.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    const at = clientX - box.left;
    const i = Math.round(((at - PAD.left) / plotW) * (points.length - 1));
    setHover(Math.min(points.length - 1, Math.max(0, i)));
  }

  return (
    <div ref={host} className={cn("relative", className)}>
      <svg
        width={width}
        height={H}
        className="touch-none"
        onPointerMove={(e) => aim(e.clientX)}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`крива: від ${format(known[0]!.value)} до ${format(known.at(-1)!.value)}`}
      >
        {/* Сітка — на крок тьмяніша за тло: вона тримає око, а не привертає його. */}
        {ticks.map((t) => (
          <line
            key={t}
            x1={PAD.left}
            x2={width - PAD.right}
            y1={y(t)}
            y2={y(t)}
            className="stroke-border/60"
            strokeWidth={1}
          />
        ))}

        {runs(points).map((run) => {
          const line = run.map((p, n) => `${n === 0 ? "M" : "L"}${x(p.i)} ${y(p.v)}`).join(" ");
          const base = PAD.top + PLOT_H;
          const key = `${run[0]!.i}-${run.at(-1)!.i}`;

          // Один самотній день — це точка, а не відрізок: лінії з нього не вийде.
          if (run.length === 1) {
            return <circle key={key} cx={x(run[0]!.i)} cy={y(run[0]!.v)} r={2.5} className="fill-primary" />;
          }

          return (
            <g key={key}>
              <path
                d={`${line} L${x(run.at(-1)!.i)} ${base} L${x(run[0]!.i)} ${base} Z`}
                className="fill-primary/10"
              />
              <path
                d={line}
                className="stroke-primary"
                strokeWidth={2}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* Приціл малюється до точок, щоб не перекреслювати їх. */}
        {hover !== null && shown?.value != null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={PAD.top}
            y2={PAD.top + PLOT_H}
            className="stroke-primary/40"
            strokeWidth={1}
          />
        )}

        {/*
          * Кільце кольором картки — щоб точка читалась там, де перетинає лінію.
          * Обводка тут не рамка, а той самий проміжок, тільки круглий.
          */}
        {last?.value != null && (
          <circle cx={x(lastIndex)} cy={y(last.value)} r={4} className="fill-primary stroke-card" strokeWidth={2} />
        )}
        {hover !== null && shown?.value != null && hover !== lastIndex && (
          <circle cx={x(hover)} cy={y(shown.value)} r={4} className="fill-primary stroke-card" strokeWidth={2} />
        )}
      </svg>

      {/* Обидва кінці осі підписані: вісь тут не від нуля, і це має бути видно. */}
      <div className="text-muted-foreground pointer-events-none absolute inset-y-0 left-0 flex flex-col justify-between py-[6px] text-[10px] tabular-nums">
        <span>{format(ceil)}</span>
        <span>{format(floor)}</span>
      </div>

      <div className="text-muted-foreground mt-1 flex justify-between text-[10px] tabular-nums">
        <span>{points[0]?.label}</span>
        <span>{points.at(-1)?.label}</span>
      </div>

      {shown && (
        <div className="bg-popover text-popover-foreground pointer-events-none absolute top-1 right-1 rounded-md border px-2 py-1 text-xs shadow-md">
          <span className="text-muted-foreground">{shown.label}</span>{" "}
          <b className="font-medium tabular-nums">
            {shown.value === null ? "немає числа" : format(shown.value)}
          </b>
        </div>
      )}
    </div>
  );
}
