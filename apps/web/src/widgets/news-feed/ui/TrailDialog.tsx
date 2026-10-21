import { useEffect, useId, useRef, useState, type MouseEvent, type RefObject } from "react";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle, ErrorNote, Note } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { NewsStory, StoryTrail } from "@/shared/api";
import { unitsOf, useStoryTrail, type StoryPace } from "@/entities/news";
import {
  CEILING,
  glowOf,
  hoursAt,
  LEVEL_WORD,
  levelOf,
  levels,
  nearestKnown,
  polyline,
  scoreShare,
  sincePublished,
  timeShare,
  trailRuns,
  typicalAt,
} from "../lib/trail";
import { StoryMultiplier } from "./parts";

/**
 * Великий графік «Хід» — по кліку на маленький у стрічці.
 *
 * Шкали ті самі, що й у маленького (`lib/trail`), — щоб великий не треба було
 * вчитись читати окремо, — але тут є місце на те, що в стовпці лише
 * вгадувалось: підписи балів і годин, назви смуг із їхніми межами, «зараз»,
 * типова крива з підписом і окрема доріжка місця на головній зі своєю віссю.
 * Точок учетверо більше: сервер віддає хід цієї однієї історії густіше
 * (`GET /api/news/stories/:id/trail`), а поки він їде — показує ті 24, що вже є.
 */

/** Позначки осі балів: круглі й такі, що на кореневій шкалі не злипаються. */
const SCORE_TICKS = [50, 100, 250, 500, 1000, 2000];
const TIME_TICKS = [
  { hours: 0.25, label: "15 хв" },
  { hours: 1, label: "1 год" },
  { hours: 3, label: "3 год" },
  { hours: 6, label: "6 год" },
  { hours: 12, label: "12 год" },
  { hours: 24, label: "24 год" },
  { hours: 48, label: "48 год" },
];

/** Поля: ліворуч — підписи балів, праворуч — назви смуг. */
const LEFT = 44;
const RIGHT = 88;
const SCORE_TOP = 18;
const SCORE_BOTTOM = 258;
const RANK_TOP = 286;
const RANK_BOTTOM = 318;
const HEIGHT = 330;

export function TrailDialog({
  story,
  median,
  pace,
}: {
  story: NewsStory;
  median: number | null;
  pace: StoryPace;
}) {
  const detail = useStoryTrail(story.id);
  const trail = detail.data?.trail ?? story.trail;
  const typical = detail.data?.typical ?? null;
  const units = unitsOf(story.sourceKind);
  const level = median !== null && story.score !== null ? levelOf(story.score, median) : null;
  const tone = level && median !== null ? levels(median).find((l) => l.key === level)?.tone : undefined;

  return (
    <DialogContent className="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle className="pr-6 leading-snug">
          <a href={story.url} target="_blank" rel="noreferrer" className="hover:underline">
            {story.title}
          </a>
        </DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
            <span>{story.sourceTitle}</span>
            {story.score !== null && (
              <span className="text-foreground font-medium">
                {fmt.whole(story.score)} {units.score}
              </span>
            )}
            <StoryMultiplier story={story} />
            {level && <span className={cn("font-medium", tone)}>{LEVEL_WORD[level]}</span>}
            <span>{fmt.age(story.ageHours)}</span>
            {story.growth !== null && <span>{Math.round(story.growth)} за годину</span>}
            {trail?.bestRank != null && <span>найвище — №{trail.bestRank}</span>}
          </div>
        </DialogDescription>
      </DialogHeader>

      {trail && trail.points.some((p) => p !== null) ? (
        <BigTrail trail={trail} typical={typical} median={median} pace={pace} unit={units.score} />
      ) : (
        <Note>замірів ще немає</Note>
      )}
      {detail.error && <ErrorNote error={detail.error} />}
    </DialogContent>
  );
}

function BigTrail({
  trail,
  typical,
  median,
  pace,
  unit,
}: {
  trail: StoryTrail;
  typical: (number | null)[] | null;
  median: number | null;
  pace: StoryPace;
  unit: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const width = useWidth(host);
  const [hover, setHover] = useState<number | null>(null);
  const uid = `big-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const { points, ranks, spanHours } = trail;
  const n = points.length;
  const last = n - 1;
  const plotW = Math.max(width - LEFT - RIGHT, 1);
  const right = LEFT + plotW;
  const X = (share: number) => LEFT + share * plotW;
  const xi = (i: number) => X(timeShare(hoursAt(spanHours, i, n)));
  const Y = (score: number) => SCORE_TOP + (1 - scoreShare(score)) * (SCORE_BOTTOM - SCORE_TOP);
  const R = (rank: number) => RANK_TOP + ((Math.min(rank, 30) - 1) / 29) * (RANK_BOTTOM - RANK_TOP);

  const end = nearestKnown(points, last)!;
  const at = hover ?? end;
  const level = median === null ? null : levelOf(points[at]!, median);

  const seen = { line: "", area: "", edges: "" };
  const guessed = { line: "", area: "" };
  for (const run of trailRuns(points)) {
    const into = run.guess ? guessed : seen;
    into.line += `M${run.part.map((p) => `${xi(p.i)} ${Y(p.v)}`).join(" L")} `;
    into.area += `M${xi(run.part[0]!.i)} ${SCORE_BOTTOM} ${run.part.map((p) => `L${xi(p.i)} ${Y(p.v)}`).join(" ")} L${xi(run.part.at(-1)!.i)} ${SCORE_BOTTOM} Z `;
    if (!run.guess) {
      for (const p of [run.part[0]!, run.part.at(-1)!]) seen.edges += `M${xi(p.i)} ${SCORE_BOTTOM} L${xi(p.i)} ${Y(p.v)} `;
    }
  }

  const zones = (median === null ? [] : levels(median)).map((zone) => ({
    ...zone,
    top: zone.to === Infinity ? SCORE_TOP : Y(zone.to),
    bottom: zone.from === 0 ? SCORE_BOTTOM : Y(zone.from),
    current: zone.key === level,
  }));

  // Типова — на своїй сітці повних двох діб, де точки рівномірні по всій осі.
  const typicalLine = typical?.map((v, k) => (v === null ? null : ([X(k / (typical.length - 1)), Y(v)] as [number, number])));
  const typicalEnd = typicalLine?.findLast((p) => p !== null) ?? null;
  const typicalNow = typical ? typicalAt(typical, hoursAt(spanHours, at, n)) : null;

  // Місце на головній: лінія, де відоме; поза головною — тонкий пунктир під доріжкою.
  const rankLine = polyline(ranks.map((r, i) => (r === null ? null : [xi(i), R(r)])));
  const lone = ranks.flatMap((r, i) => (r !== null && ranks[i - 1] == null && ranks[i + 1] == null ? [i] : []));
  const offFront = polyline(points.map((p, i) => (p !== null && ranks[i] === null ? [xi(i), RANK_BOTTOM + 4] : null)));

  const follow = (e: MouseEvent) => {
    const box = host.current?.getBoundingClientRect();
    if (!box) return;
    const share = (e.clientX - box.left - LEFT) / plotW;
    // Точки рівномірні, але займають лише початок осі — до віку історії.
    const reach = timeShare(spanHours);
    const i = reach > 0 ? Math.round((share / reach) * last) : last;
    setHover(nearestKnown(points, Math.min(Math.max(i, 0), last)));
  };

  const tipLeft = xi(at) > width - 200 ? xi(at) - 12 - 180 : xi(at) + 12;
  const tipTop = Math.min(Math.max(Y(points[at]!) - 20, 0), SCORE_BOTTOM - 80);

  return (
    <div className="grid gap-3">
      <div ref={host} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} className="absolute inset-0 overflow-visible text-[10px]" aria-hidden>
            <defs>
              {(["seen", "guess"] as const).map((kind) => (
                <linearGradient
                  key={kind}
                  id={`${uid}-${kind}`}
                  gradientUnits="userSpaceOnUse"
                  x1="0"
                  y1={SCORE_TOP}
                  x2="0"
                  y2={SCORE_BOTTOM}
                  className={kind === "guess" ? "text-warning" : "text-primary"}
                >
                  <stop offset="0" stopColor="currentColor" stopOpacity={0.3} />
                  <stop offset="1" stopColor="currentColor" stopOpacity={0.03} />
                </linearGradient>
              ))}
              {zones.map((zone) => (
                <linearGradient
                  key={zone.key}
                  id={`${uid}-${zone.key}`}
                  gradientUnits="userSpaceOnUse"
                  x1="0"
                  y1={zone.top}
                  x2="0"
                  y2={zone.bottom}
                  className={zone.tone}
                >
                  <stop offset="0" stopColor="currentColor" stopOpacity={glowOf(zone.glow, zone.current)} />
                  <stop offset="1" stopColor="currentColor" stopOpacity={glowOf(zone.glow, zone.current) / 5} />
                </linearGradient>
              ))}
            </defs>

            {/* Смуги рівнів із назвами й межами праворуч. */}
            {zones.map((zone) => (
              <g key={zone.key}>
                <rect
                  x={LEFT}
                  width={plotW}
                  y={zone.top}
                  height={Math.max(zone.bottom - zone.top, 0)}
                  fill={`url(#${uid}-${zone.key})`}
                />
                {zone.from > 0 && (
                  <line
                    x1={LEFT}
                    x2={right}
                    y1={zone.bottom}
                    y2={zone.bottom}
                    className={cn(zone.tone, "stroke-current opacity-50")}
                    strokeDasharray="3 3"
                  />
                )}
                <text
                  x={right + 10}
                  y={(zone.top + zone.bottom) / 2}
                  className={cn(zone.tone, "fill-current text-xs", zone.current ? "font-semibold" : "opacity-60")}
                >
                  {LEVEL_WORD[zone.key]}
                </text>
                {zone.from > 0 && (
                  <text x={right + 10} y={(zone.top + zone.bottom) / 2 + 13} className="fill-muted-foreground tabular-nums">
                    від {fmt.whole(zone.from)}
                  </text>
                )}
              </g>
            ))}

            {/* Сітка: бали ліворуч, години між графіком і доріжкою. */}
            {[0, ...SCORE_TICKS.filter((t) => t <= CEILING)].map((t) => (
              <g key={t}>
                <line x1={LEFT} x2={right} y1={Y(t)} y2={Y(t)} className="stroke-foreground/6" />
                <text x={LEFT - 6} y={Y(t) + 3} textAnchor="end" className="fill-muted-foreground tabular-nums">
                  {fmt.whole(t)}
                </text>
              </g>
            ))}
            {TIME_TICKS.map((tick, k) => (
              <g key={tick.hours}>
                <line
                  x1={X(timeShare(tick.hours))}
                  x2={X(timeShare(tick.hours))}
                  y1={SCORE_TOP}
                  y2={SCORE_BOTTOM}
                  className="stroke-foreground/6"
                />
                <line
                  x1={X(timeShare(tick.hours))}
                  x2={X(timeShare(tick.hours))}
                  y1={RANK_TOP}
                  y2={RANK_BOTTOM}
                  className="stroke-foreground/6"
                />
                <text
                  x={X(timeShare(tick.hours))}
                  y={SCORE_BOTTOM + 14}
                  textAnchor={k === TIME_TICKS.length - 1 ? "end" : "middle"}
                  className="fill-muted-foreground tabular-nums"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {/* Те, чого ще не було, — затінене, з рискою «зараз». */}
            {spanHours < 48 && (
              <>
                <rect
                  x={xi(last)}
                  width={Math.max(right - xi(last), 0)}
                  y={SCORE_TOP}
                  height={RANK_BOTTOM - SCORE_TOP}
                  className="fill-background/60"
                />
                <line
                  x1={xi(last)}
                  x2={xi(last)}
                  y1={SCORE_TOP - 4}
                  y2={RANK_BOTTOM}
                  className="stroke-muted-foreground/50"
                  strokeDasharray="2 3"
                />
                <text x={xi(last)} y={SCORE_TOP - 7} textAnchor="middle" className="fill-muted-foreground">
                  зараз
                </text>
              </>
            )}

            {/* Типова історія з головної або, поки її немає, типовий бал джерела. */}
            {typicalLine ? (
              <>
                <path
                  d={polyline(typicalLine)}
                  className="stroke-muted-foreground/80"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                  fill="none"
                />
                {typicalEnd && (
                  <text
                    x={typicalEnd[0] + (typicalEnd[0] > right - 50 ? -4 : 4)}
                    y={typicalEnd[1] - 5}
                    textAnchor={typicalEnd[0] > right - 50 ? "end" : "start"}
                    className="fill-muted-foreground"
                  >
                    типова
                  </text>
                )}
              </>
            ) : (
              median !== null && (
                <>
                  <line
                    x1={LEFT}
                    x2={right}
                    y1={Y(median)}
                    y2={Y(median)}
                    className="stroke-muted-foreground/60"
                    strokeDasharray="5 4"
                  />
                  <text x={LEFT + 4} y={Y(median) - 4} className="fill-muted-foreground">
                    типово {fmt.whole(median)}
                  </text>
                </>
              )
            )}

            {/* Сама історія: виміряне бірюзовим, здогад між замірами жовтим. */}
            <path d={guessed.area} fill={`url(#${uid}-guess)`} />
            <path d={seen.area} fill={`url(#${uid}-seen)`} />
            <path d={seen.edges} className="stroke-primary/30" />
            <path
              d={guessed.line}
              className="stroke-warning"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d={seen.line}
              className="stroke-primary"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            {/* Доріжка місця на головній: №1 угорі, №30 унизу. */}
            <rect
              x={LEFT}
              width={plotW}
              y={RANK_TOP - 3}
              height={RANK_BOTTOM - RANK_TOP + 6}
              rx={3}
              className="fill-foreground/3"
            />
            <text x={LEFT - 6} y={R(1) + 3} textAnchor="end" className="fill-muted-foreground">
              №1
            </text>
            <text x={LEFT - 6} y={R(30) + 3} textAnchor="end" className="fill-muted-foreground">
              №30
            </text>
            <text x={right + 10} y={(RANK_TOP + RANK_BOTTOM) / 2 + 4} className="fill-muted-foreground text-xs">
              на головній
            </text>
            <path d={offFront} className="stroke-muted-foreground/40" strokeDasharray="2 3" fill="none" />
            <path d={rankLine} className="stroke-foreground/80" strokeWidth={1.5} fill="none" strokeLinejoin="round" />
            {lone.map((i) => (
              <circle key={i} cx={xi(i)} cy={R(ranks[i]!)} r={1.75} className="fill-foreground/80" />
            ))}

            {/* Останній замір і його бали. */}
            {pace === "hot" && (
              <circle
                cx={xi(end)}
                cy={Y(points[end]!)}
                r={4}
                className="fill-primary/60 motion-safe:animate-ping"
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              />
            )}
            <circle
              cx={xi(end)}
              cy={Y(points[end]!)}
              r={4}
              className={pace === "flat" ? "fill-muted-foreground" : "fill-primary"}
            />
            <text
              x={xi(end) - 7}
              y={Y(points[end]!) - 7}
              textAnchor="end"
              className="fill-foreground text-xs font-medium tabular-nums"
            >
              {fmt.whole(points[end]!)}
            </text>

            {/* Курсор: риска через обидва графіки й крапки на них. */}
            {hover !== null && (
              <>
                <line
                  x1={xi(hover)}
                  x2={xi(hover)}
                  y1={SCORE_TOP}
                  y2={RANK_BOTTOM}
                  className="stroke-muted-foreground/60"
                />
                <circle
                  cx={xi(hover)}
                  cy={Y(points[hover]!)}
                  r={4}
                  className="fill-foreground stroke-background"
                  strokeWidth={2}
                />
                {ranks[hover] != null && (
                  <circle cx={xi(hover)} cy={R(ranks[hover]!)} r={3} className="fill-foreground stroke-background" />
                )}
              </>
            )}
            <rect
              x={LEFT}
              y={SCORE_TOP}
              width={plotW}
              height={RANK_BOTTOM - SCORE_TOP}
              fill="transparent"
              onMouseMove={follow}
              onMouseLeave={() => setHover(null)}
            />
          </svg>
        )}

        {hover !== null && (
          <div
            className="bg-popover text-popover-foreground pointer-events-none absolute z-10 w-[180px] rounded-md border px-2.5 py-1.5 text-xs shadow-md tabular-nums"
            style={{ left: tipLeft, top: tipTop }}
          >
            <div>
              <span className="font-medium">
                {fmt.whole(points[hover]!)} {unit}
              </span>
              {level !== null && <span className="text-muted-foreground"> · {LEVEL_WORD[level]}</span>}
            </div>
            <div className="text-muted-foreground">{sincePublished(hoursAt(spanHours, hover, n))} від публікації</div>
            {typicalNow !== null && <div className="text-muted-foreground">типово — {fmt.whole(typicalNow)}</div>}
            <div className="text-muted-foreground">
              {ranks[hover] == null ? "не на головній" : `№${ranks[hover]} на головній`}
            </div>
          </div>
        )}
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <Swatch className="bg-primary h-0.5">виміряно</Swatch>
        <Swatch className="bg-warning h-0.5">замірів не було</Swatch>
        <Swatch className="border-muted-foreground h-0 border-t border-dashed">
          {typical ? "типова історія з головної" : "типовий бал джерела"}
        </Swatch>
        <Swatch className="bg-foreground/80 h-0.5">місце на головній</Swatch>
      </div>
    </div>
  );
}

function Swatch({ className, children }: { className: string; children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("inline-block w-4 rounded-full", className)} aria-hidden />
      {children}
    </span>
  );
}

/** Ширина полотна — графік малюється в справжніх пікселях, щоб підписи не розтягувались разом із ним. */
function useWidth(host: RefObject<HTMLDivElement | null>): number {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry?.contentRect.width ?? 0)));
    watch.observe(el);
    return () => watch.disconnect();
  }, [host]);
  return width;
}
