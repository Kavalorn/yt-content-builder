"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDownIcon, ArrowUpIcon, TimerIcon } from "lucide-react";
import type { AnalyticsRange, AnalyticsTotals, AnalyticsVideo } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import {
  InfoTip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import { rangeName } from "@/entities/analytics";

/**
 * Відео каналу — таблицею, з усім, що про кожне відомо.
 *
 * Таблиця, а не плитки: тут десяток чисел на рядок, і читають їх стовпчиками
 * — «де найбільший відрив», «де провалився CTR». Плитки змушували б
 * порівнювати очима через увесь екран.
 *
 * Числа — за обраний проміжок, крім двох колонок, які від проміжку не
 * залежать за змістом: «через 30 с» (крива утримання одна на все життя відео)
 * і «старт» (перші дні після виходу — вони в кожного відео свої).
 *
 * Підписки й відписки — окремими стовпцями, а не різницею: інакше не видно, на
 * якому відео відписуються. Обидва числа — лише те, що сталося на сторінці
 * самого відео: YouTube інакше їх до відео не прив'язує. З відписками це
 * помітно — більшість іде з головної каналу чи зі списку підписок, тож над
 * таблицею сказано, скільки з усіх відписок каналу дісталося відео.
 *
 * Натиснута назва веде на сторінку відео: утримання з розділами, старт по днях,
 * звідки приходять.
 *
 * Дохід і RPM — лише в каналу, якому Google віддає гроші: без монетизації цих
 * колонок немає зовсім.
 *
 * Без аналітики таблиця живе лічильниками — як і раніше: перегляди, темп,
 * приріст за добу.
 */

type Row = AnalyticsVideo;

type Column = {
  key: string;
  label: string;
  hint: string;
  /** Чим сортувати; `null` — значення немає, рядок іде в кінець. */
  sort: (v: Row) => number | null;
  cell: (v: Row) => ReactNode;
  /** Колонка доходу — є лише там, де Google віддає гроші. */
  money?: boolean;
};

const dash = <span className="text-muted-foreground">—</span>;

/** Обидва боки й різниця — у підказці до кожного з двох стовпців підписок. */
const subsTitle = (t: AnalyticsTotals): string =>
  `підписалось ${fmt.whole(t.subsGained)}, відписалось ${fmt.whole(t.subsLost)}, ` +
  `разом ${fmt.delta(t.subsGained - t.subsLost)}`;

/** Відрив від звичайного: підсвічено лише помітне — від півтора разу вгору й від половини вниз. */
function Times({ value, title }: { value: number | null; title?: string }) {
  if (value === null) return dash;
  const tone = value >= 1.5 ? "text-success" : value <= 0.5 ? "text-destructive" : "text-muted-foreground";
  return (
    <span className={cn("tabular-nums", tone)} title={title}>
      {fmt.times(value)}
    </span>
  );
}

const DEEP: Column[] = [
  {
    key: "views",
    label: "Перегляди",
    hint: "за проміжок",
    sort: (v) => v.period?.views ?? null,
    cell: (v) => (v.period ? fmt.whole(v.period.views) : dash),
  },
  {
    key: "watch",
    label: "Час перегляду",
    hint: "за проміжок",
    sort: (v) => v.period?.minutes ?? null,
    cell: (v) => (v.period ? fmt.watch(v.period.minutes) : dash),
  },
  {
    key: "pct",
    label: "Дивляться",
    hint: "яку частку відео в середньому дивляться — і скільки це хвилин",
    sort: (v) => v.period?.avgViewPct ?? null,
    cell: (v) =>
      v.period?.avgViewPct != null ? (
        <span className="grid justify-items-end leading-tight">
          <span>{fmt.percent(v.period.avgViewPct)}</span>
          {v.period.avgViewSec !== null && (
            <span className="text-muted-foreground text-[11px]">{fmt.clock(v.period.avgViewSec)}</span>
          )}
        </span>
      ) : (
        dash
      ),
  },
  {
    key: "hold",
    label: "Через 30 с",
    hint: "скільки глядачів лишається після перших тридцяти секунд — за все життя відео",
    sort: (v) => v.hold30,
    cell: (v) => (v.hold30 === null ? dash : fmt.percent(Math.min(v.hold30, 1))),
  },
  {
    key: "impressions",
    label: "Покази",
    hint: "скільки разів мініатюру показали — за проміжок",
    sort: (v) => v.period?.impressions ?? null,
    cell: (v) => (v.period?.impressions != null ? fmt.whole(v.period.impressions) : dash),
  },
  {
    key: "ctr",
    label: "CTR",
    hint: "яка частка показів закінчилась переглядом — за проміжок",
    sort: (v) => v.period?.ctr ?? null,
    cell: (v) => (v.period?.ctr != null ? fmt.percent(v.period.ctr) : dash),
  },
  {
    key: "subs",
    label: "Підписки",
    hint: "скільки підписалось зі сторінки цього відео — за проміжок",
    sort: (v) => v.period?.subsGained ?? null,
    cell: (v) =>
      v.period ? <span title={subsTitle(v.period)}>{fmt.delta(v.period.subsGained)}</span> : dash,
  },
  {
    key: "unsubs",
    label: "Відписки",
    hint: "скільки відписалось зі сторінки цього відео — за проміжок",
    sort: (v) => v.period?.subsLost ?? null,
    cell: (v) =>
      v.period ? (
        <span
          className={v.period.subsLost > 0 ? "text-destructive" : "text-muted-foreground"}
          title={subsTitle(v.period)}
        >
          {fmt.delta(-v.period.subsLost)}
        </span>
      ) : (
        dash
      ),
  },
  {
    key: "revenue",
    label: "Дохід",
    hint: "орієнтовний дохід відео після частки YouTube, у доларах — за проміжок",
    sort: (v) => v.period?.revenue ?? null,
    cell: (v) => (v.period?.revenue != null ? fmt.dollars(v.period.revenue) : dash),
    money: true,
  },
  {
    key: "rpm",
    label: "RPM",
    hint: "дохід на тисячу переглядів відео — за проміжок",
    sort: (v) => v.period?.rpm ?? null,
    cell: (v) =>
      v.period?.rpm != null ? (
        <span title={v.period.playbackCpm != null ? `CPM ${fmt.dollars(v.period.playbackCpm)}` : undefined}>
          {fmt.dollars(v.period.rpm)}
        </span>
      ) : (
        dash
      ),
    money: true,
  },
  {
    key: "launch",
    label: "Старт",
    hint: "перегляди за перші дні після виходу проти десяти попередніх відео за ті самі дні",
    sort: (v) => v.launch?.ratio ?? null,
    cell: (v) => (
      <Times
        value={v.launch?.ratio ?? null}
        title={
          v.launch
            ? `за перші ${v.launch.days} дн.: ${fmt.whole(v.launch.views)} переглядів${
                v.launch.typical !== null ? `, у попередніх типово ${fmt.whole(v.launch.typical)}` : ""
              }`
            : undefined
        }
      />
    ),
  },
];

const LIVE: Column[] = [
  {
    key: "views",
    label: "Перегляди",
    hint: "лічильник YouTube зараз",
    sort: (v) => v.views,
    cell: (v) => fmt.whole(v.views),
  },
  {
    key: "pace",
    label: "Темп",
    hint: "переглядів за добу життя — чесне порівняння свіжого зі старим",
    sort: (v) => v.perDay,
    cell: (v) => fmt.whole(v.perDay),
  },
  {
    key: "day",
    label: "За добу",
    hint: "приріст за минулу добу за нашими знімками",
    sort: (v) => v.dayViews,
    cell: (v) => (v.dayViews === null ? dash : fmt.delta(v.dayViews)),
  },
  {
    key: "likes",
    label: "Лайки",
    hint: "лайків від переглядів",
    sort: (v) => (v.likes !== null && v.views > 0 ? v.likes / v.views : null),
    cell: (v) => (v.likes !== null && v.views > 0 ? fmt.percent(v.likes / v.views) : dash),
  },
  {
    key: "outlier",
    label: "Відрив",
    hint: "у скільки разів темп вищий за типовий для каналу",
    sort: (v) => v.outlier,
    cell: (v) => <Times value={v.outlier} />,
  },
];

export function ChannelVideos({
  videos,
  range,
  channel = null,
}: {
  videos: AnalyticsVideo[];
  /** `null` — аналітики немає, таблиця на лічильниках. */
  range: AnalyticsRange | null;
  /** Підсумки каналу за той самий проміжок — щоб сказати, скільки відписок дісталося відео. */
  channel?: AnalyticsTotals | null;
}) {
  // Каналу без монетизації колонки доходу були б стовпцями прочерків.
  const earning = videos.some((v) => v.period?.revenue != null);
  const columns = range ? DEEP.filter((c) => !c.money || earning) : LIVE;
  const unsubs = videos.reduce((sum, v) => sum + (v.period?.subsLost ?? 0), 0);
  const [sort, setSort] = useState<{ key: string; desc: boolean }>({ key: "views", desc: true });

  if (videos.length === 0) return null;

  const column = columns.find((c) => c.key === sort.key) ?? columns[0]!;
  const rows = [...videos].sort((a, b) => {
    const x = column.sort(a);
    const y = column.sort(b);
    // Порожнє — у кінці за будь-якого напряму: «немає числа» не менше за нуль.
    if (x === null && y === null) return b.publishedAt - a.publishedAt;
    if (x === null) return 1;
    if (y === null) return -1;
    return sort.desc ? y - x : x - y;
  });

  const toggle = (key: string) =>
    setSort((now) => (now.key === key ? { key, desc: !now.desc } : { key, desc: true }));

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-lg font-semibold">Відео</h2>
        <span className="text-muted-foreground text-xs">
          {videos.length}
          {range ? ` · числа за ${rangeName(range)}` : " · лічильники YouTube"}
        </span>
        {range && channel && channel.subsLost > 0 && (
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
            до відео прив'язано {fmt.whole(Math.min(unsubs, channel.subsLost))} з{" "}
            {fmt.whole(channel.subsLost)} відписок
            <InfoTip label="Чому не всі відписки">
              YouTube прив'язує до відео лише ті відписки, що сталися на сторінці цього відео.
              Відписки з головної каналу чи зі списку підписок до жодного відео не належать — вони
              є лише в підсумку каналу.
            </InfoTip>
          </span>
        )}
      </div>

      {/* Таблиця ширша за телефон: гортається сама, а назва лишається на місці. */}
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="bg-background sticky left-0 z-10 min-w-44 sm:min-w-56">Відео</TableHead>
              {columns.map((c) => {
                const active = c.key === column.key;
                return (
                  <TableHead
                    key={c.key}
                    className="text-right"
                    aria-sort={active ? (sort.desc ? "descending" : "ascending") : "none"}
                  >
                    <button
                      type="button"
                      title={c.hint}
                      onClick={() => toggle(c.key)}
                      className={cn(
                        "hover:text-foreground inline-flex items-center gap-1 whitespace-nowrap transition-colors",
                        active && "text-foreground",
                      )}
                    >
                      {c.label}
                      {active &&
                        (sort.desc ? <ArrowDownIcon className="size-3" /> : <ArrowUpIcon className="size-3" />)}
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.map((v) => (
              <TableRow key={v.id} className="group">
                <TableCell className="bg-background group-hover:bg-muted sticky left-0 z-10 max-w-52 min-w-44 sm:max-w-104 sm:min-w-56">
                  <div className="flex items-start gap-3">
                    {/* Мініатюра тут не прикраса: за нею відео впізнають швидше, ніж за назвою.
                        Не завантажилась — лишається тихе місце її розміру, а не значок зламаного файла. */}
                    <span className="bg-sunken relative hidden h-10 w-18 shrink-0 overflow-hidden rounded sm:block">
                      {v.thumb && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={v.thumb}
                          alt=""
                          className="size-full object-cover"
                          loading="lazy"
                          onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                        />
                      )}
                      {/* Тривалість — у куті мініатюри, як на самому YouTube: поруч із датою
                          «8:28» читалось би як час виходу. */}
                      <span className="absolute right-0.5 bottom-0.5 rounded-sm bg-black/80 px-1 text-[10px] leading-4 text-white tabular-nums">
                        {fmt.clock(v.durationSec)}
                      </span>
                    </span>
                    <div className="grid min-w-0 gap-0.5">
                      <Link
                        href={`/analytics/${encodeURIComponent(v.id)}`}
                        className="hover:text-primary line-clamp-2 text-sm transition-colors"
                        title={v.title}
                      >
                        {v.title}
                      </Link>
                      <span className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                        {v.scheduledAt ? (
                          <span className="text-warning">вийде {fmt.stamp(v.scheduledAt)}</span>
                        ) : (
                          <span>{fmt.day(v.publishedAt)}</span>
                        )}
                        <span className="inline-flex items-center gap-0.5 sm:hidden">
                          <TimerIcon className="size-3" aria-label="тривалість" />
                          {fmt.clock(v.durationSec)}
                        </span>
                        {v.privacy && v.privacy !== "public" && !v.scheduledAt && (
                          <span>{v.privacy === "unlisted" ? "за посиланням" : "приховане"}</span>
                        )}
                        {v.jobId && (
                          <Link href={`/jobs/${v.jobId}`} className="text-primary hover:underline">
                            наше
                          </Link>
                        )}
                      </span>
                    </div>
                  </div>
                </TableCell>
                {columns.map((c) => (
                  <TableCell key={c.key} className="text-right text-sm tabular-nums">
                    {c.cell(v)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
