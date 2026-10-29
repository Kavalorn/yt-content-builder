"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import { fmt } from "@/shared/lib";
import { Button, ErrorNote, InfoTip, Note, Segmented, SeriesChart, Skeleton } from "@/shared/ui";
import {
  KpiTile,
  metricOf,
  metricsFor,
  moneyNote,
  pointLabel,
  seriesValues,
  useVideoAnalytics,
  type MetricKey,
} from "@/entities/analytics";
import { AnalyticsAccess } from "@/widgets/analytics-access";
import { TrafficSources } from "@/widgets/traffic-sources";
import { VideoLaunch } from "./VideoLaunch";
import { VideoRetention } from "./VideoRetention";

/**
 * Одне відео — усе, що про нього відомо.
 *
 * Сюди приходять з одним питанням: «чому це відео вийшло таким». Відповіді
 * складені в тому порядку, у якому їх шукають: як стартувало проти звичайного,
 * де глядачі йдуть, звідки приходять, як жило по днях.
 *
 * Числа тут — за все життя відео, а не за проміжок сторінки каналу: про одне
 * відео питають «як воно», а не «як воно в останні 28 днів».
 */

const DAILY: { value: MetricKey; label: string; need: "reach" | "money" | null }[] = [
  { value: "views", label: "Перегляди", need: null },
  { value: "impressions", label: "Покази", need: "reach" },
  { value: "ctr", label: "CTR", need: "reach" },
  { value: "revenue", label: "Дохід", need: "money" },
];

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-card grid content-start gap-3 rounded-lg border p-4">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </section>
  );
}

export function AnalyticsVideoPage() {
  const { videoId } = useParams<{ videoId: string }>();
  const { data, isPending, error } = useVideoAnalytics(videoId);
  const [daily, setDaily] = useState<MetricKey>("views");

  const video = data?.video;
  const life = video?.lifetime ?? null;
  const reach = data?.series.some((p) => p.impressions !== null) ?? false;
  const money = data?.series.some((p) => p.revenue !== null) ?? false;
  const dailyOptions = DAILY.filter((o) => (o.need === "reach" ? reach : o.need === "money" ? money : true));
  const dailyMetric = metricOf(dailyOptions.some((o) => o.value === daily) ? daily : "views");
  const metrics = metricsFor(life);

  return (
    <>
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/analytics">
            <ArrowLeftIcon /> Аналітика
          </Link>
        </Button>
      </div>

      <ErrorNote error={error} />
      {isPending && <Skeleton className="h-40 w-full" />}

      {data && video && (
        <>
          <header className="flex flex-wrap items-start gap-4">
            <span className="bg-sunken relative block aspect-video w-full max-w-72 overflow-hidden rounded-md sm:w-56">
              {video.thumb && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={video.thumb}
                  alt=""
                  className="size-full object-cover"
                  onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                />
              )}
              <span className="absolute right-1 bottom-1 rounded-sm bg-black/80 px-1 text-xs text-white tabular-nums">
                {fmt.clock(video.durationSec)}
              </span>
            </span>
            {/* Назва — не вужча за 16rem: на телефоні вона переноситься під мініатюру,
                а не стискається біля неї в стовпчик по слову. */}
            <div className="grid min-w-64 flex-1 gap-2">
              <h2 className="text-lg leading-snug font-semibold">{video.title}</h2>
              <span className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                {video.scheduledAt ? (
                  <span className="text-warning">вийде {fmt.stamp(video.scheduledAt)}</span>
                ) : (
                  <span>вийшло {fmt.stamp(video.publishedAt)}</span>
                )}
                <span>зараз {fmt.whole(video.views)} переглядів</span>
                {video.jobId && (
                  <Link href={`/jobs/${video.jobId}`} className="text-primary hover:underline">
                    задача конвеєра
                  </Link>
                )}
              </span>
              <span className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={video.url} target="_blank" rel="noreferrer">
                    YouTube <ExternalLinkIcon />
                  </a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={video.studioUrl} target="_blank" rel="noreferrer">
                    Studio <ExternalLinkIcon />
                  </a>
                </Button>
              </span>
            </div>
          </header>

          <AnalyticsAccess channel={data.channel} deep={data.deep} />

          {life ? (
            <div
              className={
                metrics.length > 6
                  ? "grid grid-cols-2 gap-2.5 md:grid-cols-4 xl:grid-cols-8"
                  : "grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6"
              }
            >
              {metrics.map((m) => {
                const value = m.total(life);
                return (
                  <KpiTile
                    key={m.key}
                    label={m.label}
                    hint={`${m.hint} — за все життя відео`}
                    value={value === null ? "—" : m.format(value)}
                    note={
                      m.key === "duration" && life.avgViewPct !== null
                        ? `${fmt.percent(life.avgViewPct)} відео`
                        : m.key === "subs"
                          ? `+${fmt.whole(life.subsGained)} / −${fmt.whole(life.subsLost)}`
                          : m.reach && value !== null && life.reachDays > 0
                            ? `за ${life.reachDays} дн. звітів`
                            : m.reach
                              ? "звіт ще готується"
                              : m.money
                                ? moneyNote(m.key, life)
                                : undefined
                    }
                    trend={seriesValues(m, data.series)}
                  />
                );
              })}
            </div>
          ) : (
            !video.scheduledAt && <Note>Аналітики цього відео ще немає.</Note>
          )}

          {life && (
            <div className="grid gap-4 xl:grid-cols-2">
              <Card title="Старт проти типового">
                <VideoLaunch launch={data.launch} video={video} />
              </Card>
              <Card title="Утримання">
                <VideoRetention retention={data.retention} video={video} />
              </Card>
            </div>
          )}

          {data.series.length > 0 && (
            <section className="bg-card grid gap-3 rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1 text-sm font-medium">
                  {dailyMetric.label} {data.bucket === "month" ? "по місяцях" : "по днях"} від виходу
                  <InfoTip>
                    Дні — такі, як їх рахує YouTube: за часом Каліфорнії, на десять годин позаду
                    Києва. Тому відео, що вийшло після опівночі за Києвом, стоїть на попередній даті.
                  </InfoTip>
                </h3>
                {dailyOptions.length > 1 && (
                  <Segmented value={dailyMetric.key} onChange={setDaily} options={dailyOptions} />
                )}
              </div>
              <SeriesChart
                count={data.series.length}
                xLabel={(i) => pointLabel(data.series[i]!.day, data.bucket, true)}
                axisLabel={(i) => pointLabel(data.series[i]!.day, data.bucket)}
                series={[
                  {
                    key: dailyMetric.key,
                    label: dailyMetric.label,
                    values: seriesValues(dailyMetric, data.series),
                    tone: "accent",
                    area: true,
                  },
                ]}
                format={dailyMetric.format}
                axisFormat={dailyMetric.axis}
                ariaLabel={`${dailyMetric.label} цього відео від виходу`}
              />
            </section>
          )}

          {life && (
            <section className="grid gap-3">
              <h2 className="text-lg font-semibold">Звідки приходять на це відео</h2>
              <TrafficSources traffic={data.traffic} details={["search", "external"]} />
            </section>
          )}
        </>
      )}
    </>
  );
}
