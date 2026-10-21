import { useId, useRef, useState, type MouseEvent } from "react";
import { Dialog, DialogTrigger, InfoTip, Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui";
import { cn } from "@/shared/lib";
import type { NewsStory } from "@/shared/api";
import type { StoryPace } from "@/entities/news";
import {
  glowOf,
  HORIZON_HOURS,
  hoursAt,
  LEVEL_WORD,
  levelOf,
  levels,
  nearestKnown,
  polyline,
  rankOpacity,
  scoreShare,
  sincePublished,
  timeShare,
  trailRuns,
  typicalAt,
} from "../lib/trail";
import { TrailDialog } from "./TrailDialog";

/** Риски часу, годин. Підписані раз — у заголовку стовпця, над графіками. */
const TICKS = [1, 6, 24];

/** Полотно маленького графіка — 100 на 30, розтягнуте під рамку. */
const timeX = (hours: number) => timeShare(hours) * 100;
const scoreY = (score: number) => 30 - scoreShare(score) * 28;

/**
 * Як набирала бали історія від публікації.
 *
 * Шкали однакові в усіх рядках — це й робить графік читаним з першого
 * погляду: довжина лінії — вік, висота — бали, нахил наприкінці — чи ще
 * набирає, а графіки рядків можна порівнювати між собою. Колись масштаб був
 * свій у кожного рядка, і будь-яка крива йшла з лівого нижнього кута в правий
 * верхній — графіки нічим не різнились.
 *
 * Поруч — з чим порівнювати. Три смуги тла — мало, середньо, високо (межі
 * множника «×»); смуга, де крапка, підсвічена, а біля правого краю — мітка
 * її кольору. Штрихова крива — хід типової історії з головної
 * (`NewsBoard.typicalTrail`): вище неї історія випереджає звичайну в тому ж
 * віці; поки типової немає — пласка риска, типовий бал джерела. Смужка внизу
 * — коли історія була на головній; праворуч від «зараз» затінено те, чого ще
 * не було.
 *
 * Виміряне — бірюзовим, обведене з боків, здогад між замірами — жовтим
 * (`lib/trail`). Крапка — останній замір: пульсує, коли історія
 * розганяється, сіріє, коли стала. Під курсором друга крапка йде за ним, а
 * підказка каже бали, час, типове на ту мить і місце на головній. Клік
 * відкриває великий графік (`TrailDialog`).
 *
 * Поки графік є лише в Hacker News.
 */
export function StoryTrailChart({
  story,
  typical,
  median,
  pace,
  className,
}: {
  story: NewsStory;
  /** Хід типової історії на повних двох добах; `null` — ще не набралось. */
  typical: (number | null)[] | null;
  /** Типовий бал джерела — пласка риска, поки типового ходу немає. */
  median: number | null;
  pace: StoryPace;
  className?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const fade = `trail-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const trail = story.trail;
  if (!trail || trail.points.filter((p) => p !== null).length < 2) return null;

  const { points, ranks } = trail;
  const n = points.length;
  const last = n - 1;
  const hours = (i: number) => hoursAt(trail.spanHours, i, n);
  const x = (i: number) => timeX(hours(i));
  const y = scoreY;

  const seen = { line: "", area: "", edges: "" };
  const guessed = { line: "", area: "" };
  for (const run of trailRuns(points)) {
    const into = run.guess ? guessed : seen;
    into.line += `M${run.part.map((p) => `${x(p.i)} ${y(p.v)}`).join(" L")} `;
    into.area += `M${x(run.part[0]!.i)} 30 ${run.part.map((p) => `L${x(p.i)} ${y(p.v)}`).join(" ")} L${x(run.part.at(-1)!.i)} 30 Z `;
    // Виміряний шматок обведено з боків: на пласкій ділянці межу з жовтим
    // інакше видно лише за відтінком заливки.
    if (!run.guess) {
      for (const p of [run.part[0]!, run.part.at(-1)!]) seen.edges += `M${x(p.i)} 30 L${x(p.i)} ${y(p.v)} `;
    }
  }

  // Типова — на своїй сітці повних двох діб, де точки рівномірні по всій осі.
  const typicalPath = typical
    ? polyline(typical.map((v, k) => (v === null ? null : [(k / (typical.length - 1)) * 100, y(v)])))
    : "";
  // Місце в точці трималось від попередньої точки до неї.
  const band = ranks.flatMap((rank, i) => (i > 0 && rank !== null ? [{ from: x(i - 1), to: x(i), rank }] : []));

  const end = nearestKnown(points, last)!;
  const at = hover ?? end;
  const typicalNow = typical ? typicalAt(typical, hours(at)) : null;
  const rankNow = ranks[at] ?? null;
  const follow = (e: MouseEvent) => {
    const box = plot.current?.getBoundingClientRect();
    if (!box?.width) return;
    // Точки рівномірні, але займають лише початок осі — до віку історії.
    const reach = x(last) / 100;
    const i = reach > 0 ? Math.round(((e.clientX - box.left) / box.width / reach) * last) : last;
    setHover(nearestKnown(points, Math.min(Math.max(i, 0), last)));
  };
  const spot = (i: number) => ({ left: `${x(i)}%`, top: `${(y(points[i]!) / 30) * 100}%` });

  // Смуги рівнів — від стелі до дна, ширші за поле, щоб дійти до країв рамки.
  // Під курсором підсвічена смуга тієї точки, над якою він.
  const level = median === null ? null : levelOf(points[at]!, median);
  const zones = (median === null ? [] : levels(median)).map((zone) => ({
    ...zone,
    top: zone.to === Infinity ? -6 : y(zone.to),
    bottom: zone.from === 0 ? 36 : y(zone.from),
    glow: glowOf(zone.glow, zone.key === level),
  }));
  const current = zones.find((zone) => zone.key === level);

  return (
    <Dialog>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <button
              type="button"
              aria-label="великий графік"
              className={cn(
                "bg-sunken hover:border-primary/40 focus-visible:ring-ring/50 relative block w-28 cursor-zoom-in overflow-hidden rounded-sm border px-1.5 py-1 transition-colors outline-none focus-visible:ring-[3px]",
                className,
              )}
              onMouseMove={follow}
              onMouseLeave={() => setHover(null)}
            >
              <div ref={plot} className="relative h-6.5">
                {trail.spanHours < HORIZON_HOURS && (
                  <span
                    className="bg-background/70 absolute -top-1 -right-1.5 -bottom-1"
                    style={{ left: `${x(last)}%` }}
                  />
                )}
                {hover !== null && (
                  <span
                    className="bg-muted-foreground/50 absolute -top-1 -bottom-1 w-px"
                    style={{ left: `${x(hover)}%` }}
                  />
                )}
                <svg
                  viewBox="0 0 100 30"
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full overflow-visible"
                  aria-hidden
                >
                  <defs>
                    {(["seen", "guess"] as const).map((kind) => (
                      <linearGradient
                        key={kind}
                        id={`${fade}-${kind}`}
                        gradientUnits="userSpaceOnUse"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="30"
                        className={kind === "guess" ? "text-warning" : "text-primary"}
                      >
                        <stop offset="0" stopColor="currentColor" stopOpacity={0.3} />
                        <stop offset="1" stopColor="currentColor" stopOpacity={0.03} />
                      </linearGradient>
                    ))}
                    {zones.map((zone) => (
                      <linearGradient
                        key={zone.key}
                        id={`${fade}-${zone.key}`}
                        gradientUnits="userSpaceOnUse"
                        x1="0"
                        y1={zone.top}
                        x2="0"
                        y2={zone.bottom}
                        className={zone.tone}
                      >
                        <stop offset="0" stopColor="currentColor" stopOpacity={zone.glow} />
                        <stop offset="1" stopColor="currentColor" stopOpacity={zone.glow / 5} />
                      </linearGradient>
                    ))}
                  </defs>
                  {zones.map((zone) => (
                    <rect
                      key={zone.key}
                      x={-8}
                      width={116}
                      y={zone.top}
                      height={Math.max(zone.bottom - zone.top, 0)}
                      fill={`url(#${fade}-${zone.key})`}
                    />
                  ))}
                  {zones
                    .filter((zone) => zone.from > 0)
                    .map((zone) => (
                      <line
                        key={zone.key}
                        x1={-8}
                        x2={108}
                        y1={zone.bottom}
                        y2={zone.bottom}
                        className={cn(zone.tone, "stroke-current opacity-45")}
                        strokeWidth={1}
                        strokeDasharray="2 2"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                  {/* Мітка смуги біля правого краю рамки — як стрілка на шкалі. */}
                  {current && (
                    <rect
                      x={102}
                      width={2.5}
                      y={Math.max(current.top, -3.5) + 0.8}
                      height={Math.max(Math.min(current.bottom, 33.5) - Math.max(current.top, -3.5) - 1.6, 0)}
                      className={cn(current.tone, "fill-current")}
                      fillOpacity={0.9}
                    />
                  )}
                  {TICKS.map((h) => (
                    <line
                      key={h}
                      x1={timeX(h)}
                      x2={timeX(h)}
                      y1={0}
                      y2={30}
                      className="stroke-foreground/7"
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  <path d={guessed.area} fill={`url(#${fade}-guess)`} />
                  <path d={seen.area} fill={`url(#${fade}-seen)`} />
                  <path
                    d={seen.edges}
                    className="stroke-primary/30"
                    strokeWidth={1}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                  />
                  {typical ? (
                    <path
                      d={typicalPath}
                      className="stroke-muted-foreground/70"
                      strokeWidth={1}
                      strokeDasharray="3 2"
                      fill="none"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : (
                    median !== null && (
                      <line
                        x1={0}
                        x2={100}
                        y1={y(median)}
                        y2={y(median)}
                        className="stroke-muted-foreground/40"
                        strokeWidth={1}
                        strokeDasharray="3 2"
                        vectorEffect="non-scaling-stroke"
                      />
                    )
                  )}
                  <path
                    d={guessed.line}
                    className="stroke-warning"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={seen.line}
                    className="stroke-primary"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                  />
                  {band.map((b) => (
                    <rect
                      key={b.from}
                      x={b.from}
                      width={b.to - b.from + 0.3}
                      y={31.4}
                      height={2.8}
                      className="fill-foreground"
                      fillOpacity={rankOpacity(b.rank)}
                    />
                  ))}
                </svg>
                <span className="absolute size-1 -translate-x-1/2 -translate-y-1/2" style={spot(end)}>
                  {pace === "hot" && (
                    <span className="bg-primary absolute -inset-px rounded-full motion-safe:animate-ping" />
                  )}
                  <span
                    className={cn(
                      "absolute inset-0 rounded-full",
                      pace === "flat" ? "bg-muted-foreground" : "bg-primary",
                    )}
                  />
                </span>
                {hover !== null && hover !== end && (
                  <span
                    className="bg-foreground absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={spot(hover)}
                  />
                )}
              </div>
            </button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" className="tabular-nums">
          <div>
            <span className="font-medium">{points[at]} балів</span>
            {level !== null && <span className="text-muted-foreground"> · {LEVEL_WORD[level]}</span>}
            {typicalNow !== null && (
              <span className="text-muted-foreground"> · типово {Math.round(typicalNow)}</span>
            )}
          </div>
          <div className="text-muted-foreground">{sincePublished(hours(at))} від публікації</div>
          <div className="text-muted-foreground">{rankNow === null ? "не на головній" : `№${rankNow} на головній`}</div>
          {trail.bestRank !== null && (
            <div className="text-muted-foreground">найвище — №{trail.bestRank} у рейтингу</div>
          )}
        </TooltipContent>
      </Tooltip>
      <TrailDialog story={story} median={median} pace={pace} />
    </Dialog>
  );
}

/**
 * Заголовок стовпця «Хід». Назва стоїть так само, як у сусідніх стовпців, а
 * підписи рисок часу — тонким рядком по нижньому краю шапки, раз над усіма
 * графіками: шкала в них спільна. Рядок прибитий до низу клітинки (вона
 * липка, тож і позиціонована), а відступ у нього — як у рамки графіка: так
 * цифри стають точно над рисками. Одиниці при цифрах немає — на 112 пікселях
 * «48 год» налазило на «24»; вона в ⓘ і в підказці під курсором.
 */
export function StoryTrailHead() {
  return (
    <>
      <span className="inline-flex items-center">
        Хід
        <InfoTip>
          <p>Як набирала бали історія. Шкали однакові в усіх рядках — графіки можна порівнювати.</p>
          <p>
            По горизонталі — час від публікації до 48 год, риски й цифри над ними — 1, 6, 24 і 48 год;
            праворуч від «зараз» затінено. По вертикалі — бали до 2500, під квадратним коренем: щоб 300 і
            2000 було добре видно різними.
          </p>
          <p>
            Три смуги тла: сіра — мало, менше ніж удвічі від типового балу джерела; золотава — середньо, від
            удвічі до удесятеро; бірюзова — високо, понад удесятеро. Межі ті самі, що й у множника «×».
            Смуга, де зараз крапка, підсвічена, і біля правого краю — мітка її кольору.
          </p>
          <p>Лінія: бірюзова — виміряне, жовта — замірів не було, навпростець.</p>
          <p>
            Штрихова крива — хід типової історії, що була на головній за останній тиждень: вище неї —
            випереджає звичайну в тому ж віці. Поки таких історій замало — пряма риска, типовий бал джерела.
          </p>
          <p>Смужка внизу — коли історія була на головній HN: що яскравіша, то вище місце.</p>
          <p>Крапка — останній замір: пульсує, коли історія розганяється; сіра — коли стала.</p>
          <p>Клік по графіку — великий, з підписами осей і доріжкою місця на головній.</p>
        </InfoTip>
      </span>
      <span className="absolute bottom-0.5 left-2 w-28 px-1.75" aria-hidden>
        <span className="text-muted-foreground/70 relative block h-2.5 text-[10px] leading-2.5 font-normal tabular-nums">
          {[...TICKS, HORIZON_HOURS].map((h) => (
            <span
              key={h}
              className={cn("absolute", h === HORIZON_HOURS ? "-translate-x-full" : "-translate-x-1/2")}
              style={{ left: `${timeX(h)}%` }}
            >
              {h}
            </span>
          ))}
        </span>
      </span>
    </>
  );
}
