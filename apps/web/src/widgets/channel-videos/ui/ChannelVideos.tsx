"use client";

import { useState } from "react";
import Link from "next/link";
import type { AnalyticsVideo } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Segmented, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui";

/**
 * Відео каналу з усім, що про них відомо.
 *
 * Таблиця, а не плитки: тут десяток чисел на рядок, і читають їх стовпчиками —
 * «де найбільший відрив», «де провалились коментарі». Плитки змушували б
 * порівнювати очима через весь екран.
 *
 * Сортування тут, а не на сервері, і це свідомо: відео на каналі десятки, не
 * тисячі, вони вже всі в пам'яті, і похід на сервер заради перестановки десятка
 * рядків додав би затримку там, де її можна не мати.
 */

const SORTS = [
  { value: "pace", label: "Темп", hint: "переглядів за добу життя — чесне порівняння свіжого зі старим" },
  { value: "views", label: "Перегляди", hint: "просто найбільші числа" },
  { value: "day", label: "За добу", hint: "скільки набрало за минулу добу" },
  { value: "fresh", label: "Свіже", hint: "за датою виходу" },
] as const;

type Sort = (typeof SORTS)[number]["value"];

const order = (sort: Sort) => (a: AnalyticsVideo, b: AnalyticsVideo) => {
  if (sort === "views") return b.views - a.views;
  if (sort === "fresh") return b.publishedAt - a.publishedAt;
  if (sort === "day") return (b.dayViews ?? -1) - (a.dayViews ?? -1);
  return b.perDay - a.perDay;
};

/**
 * Відрив від звичайного для цього каналу.
 *
 * Підсвічується лише помітне — від півтора разу вгору й від половини вниз.
 * Розфарбувати кожен рядок означало б зробити колір шумом: він працює, поки
 * його мало.
 */
function Outlier({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted-foreground">—</span>;

  const tone =
    value >= 1.5 ? "text-success" : value <= 0.5 ? "text-destructive" : "text-muted-foreground";

  return <span className={cn("tabular-nums", tone)}>{fmt.times(value)}</span>;
}

const share = (value: number | null) =>
  value === null ? <span className="text-muted-foreground">—</span> : fmt.percent(value);

export function ChannelVideos({ videos }: { videos: AnalyticsVideo[] }) {
  const [sort, setSort] = useState<Sort>("pace");

  if (videos.length === 0) return null;

  const rows = [...videos].sort(order(sort));

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Відео</h2>
        <span className="text-muted-foreground text-xs">{videos.length}</span>
        <Segmented
          className="ml-auto"
          value={sort}
          onChange={setSort}
          options={SORTS.map((s) => ({ value: s.value, label: s.label }))}
        />
      </div>

      {/* Таблиця ширша за телефон і має скролитись сама, а не тягнути сторінку. */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Відео</TableHead>
              <TableHead className="text-right">Перегляди</TableHead>
              <TableHead className="text-right" title="переглядів за добу життя">
                Темп
              </TableHead>
              <TableHead className="text-right" title="приріст за минулу добу">
                За добу
              </TableHead>
              <TableHead className="text-right" title="лайків від переглядів">
                Лайки
              </TableHead>
              <TableHead className="text-right" title="коментарів від переглядів">
                Коментарі
              </TableHead>
              <TableHead className="text-right" title="у скільки разів темп вищий за типовий для каналу">
                Відрив
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.map((v) => (
              <TableRow key={v.id}>
                <TableCell className="max-w-[28rem]">
                  <div className="flex items-start gap-3">
                    {v.thumb && (
                      // Мініатюра тут не прикраса: за нею відео впізнають швидше,
                      // ніж за назвою, і саме про неї найчастіше питання.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={v.thumb}
                        alt=""
                        className="bg-sunken h-10 w-[72px] shrink-0 rounded object-cover"
                        loading="lazy"
                      />
                    )}
                    <div className="grid min-w-0 gap-0.5">
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-primary truncate text-sm transition-colors"
                        title={v.title}
                      >
                        {v.title}
                      </a>
                      <span className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                        <span>{fmt.day(v.publishedAt)}</span>
                        <span>{fmt.clock(v.durationSec)}</span>
                        {v.jobId && (
                          <Link href={`/jobs/${v.jobId}`} className="text-primary hover:underline">
                            наше
                          </Link>
                        )}
                      </span>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="text-right tabular-nums">{fmt.whole(v.views)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmt.whole(v.perDay)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {v.dayViews === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    fmt.delta(v.dayViews)
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">{share(v.likeRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{share(v.commentRate)}</TableCell>
                <TableCell className="text-right">
                  <Outlier value={v.outlier} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
