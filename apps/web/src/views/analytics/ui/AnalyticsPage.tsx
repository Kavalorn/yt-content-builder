"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCwIcon } from "lucide-react";
import type { AnalyticsPeriod } from "@/shared/api";
import { ANALYTICS_PERIODS } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Button, ErrorNote, Note, Segmented, Skeleton } from "@/shared/ui";
import { PERIODS, useAnalytics, useChannelSweep } from "@/entities/analytics";
import { ChannelLabel } from "@/entities/youtube";
import { AnalyticsAccess } from "@/widgets/analytics-access";
import { Audience } from "@/widgets/audience";
import { ChannelOverview } from "@/widgets/channel-overview";
import { ChannelVideos } from "@/widgets/channel-videos";
import { TrafficSources } from "@/widgets/traffic-sources";

/**
 * Аналітика каналу.
 *
 * Що вийшло з того, що ми випустили. Питання не те саме, що в розвідки: там
 * дивляться на чужі канали й питають «що зараз заходить», тут — на свій і назад.
 *
 * Згори вниз — від загального до окремого: канал за проміжок, потім кожне
 * відео, потім звідки приходять і хто дивиться. Проміжок один на всю сторінку
 * і стоїть над усім, що від нього залежить: числа в плитках, таблиці й
 * розкладах завжди про те саме.
 *
 * Сторінка нічого не тягне з YouTube, відкриваючись: вона показує те, що вже
 * забрали обхід і завантаження аналітики. «Оновити» лишається кнопкою — воно
 * витрачає квоту, ту саму, з якої вивантажуються відео.
 *
 * Проміжок — в адресі: посилання на «аналітику за 90 днів» відкривається саме
 * так, і «назад» зі сторінки відео повертає туди ж.
 */

const isPeriod = (value: string | null): value is AnalyticsPeriod =>
  value !== null && (ANALYTICS_PERIODS as readonly string[]).includes(value);

function usePeriod(): [AnalyticsPeriod, (next: AnalyticsPeriod) => void] {
  const [period, setPeriod] = useState<AnalyticsPeriod>("28");

  // З адреси — після монтування: `useSearchParams` вимагав би межі Suspense
  // навколо всієї сторінки заради одного параметра.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("period");
    if (isPeriod(fromUrl)) setPeriod(fromUrl);
  }, []);

  const change = (next: AnalyticsPeriod) => {
    setPeriod(next);
    const url = new URL(window.location.href);
    if (next === "28") url.searchParams.delete("period");
    else url.searchParams.set("period", next);
    window.history.replaceState(window.history.state, "", url);
  };

  return [period, change];
}

export function AnalyticsPage() {
  const [period, setPeriod] = usePeriod();
  const { data: board, isPending, isPlaceholderData, error } = useAnalytics(period);
  const sweep = useChannelSweep();

  const running = board?.sweep.running || sweep.isPending;
  const channel = board?.channel ?? null;
  const deep = board?.deep;
  const hasDeep = Boolean(board?.range);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-lg font-semibold">Аналітика</h2>

        {channel && (
          <a href={channel.url} target="_blank" rel="noreferrer" className="hover:opacity-80">
            <ChannelLabel channel={channel} size="sm" />
          </a>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {hasDeep && <Segmented value={period} onChange={setPeriod} options={PERIODS} />}
          <Button
            variant="outline"
            size="sm"
            disabled={running || !board?.ready}
            onClick={() => sweep.mutate(channel?.id ?? null)}
            title="зняти лічильники й забрати свіжу аналітику"
          >
            <RefreshCwIcon className={running ? "animate-spin" : undefined} />
            {running ? "оновлюю…" : "оновити"}
          </Button>
        </div>
      </div>

      {board && (board.sweep.at || deep?.at) && (
        <p className="text-muted-foreground -mt-2 text-xs">
          {deep?.through && <>аналітика Google — до {fmt.dayLabel(deep.through, true)}; </>}
          {board.sweep.at && <>лічильники знято {fmt.stamp(board.sweep.at)}</>}
          {board.nextAt && board.nextAt > Date.now() && <> · наступне оновлення {fmt.stamp(board.nextAt)}</>}
        </p>
      )}

      <ErrorNote error={error} />
      <ErrorNote error={sweep.error} />

      {isPending && <Skeleton className="h-40 w-full" />}

      {board && !board.ready && board.note && (
        <Note>
          {board.note} —{" "}
          <Link className="text-primary hover:underline" href="/settings#channels">
            Налаштування
          </Link>
        </Note>
      )}
      {board?.ready && board.note && <Note>{board.note}</Note>}

      {board && <AnalyticsAccess channel={board.channel} deep={board.deep} />}

      {/*
        Числа видно й тоді, коли згода вже не діє: зібране нікуди не ділось, і
        дивитись на нього ключ не потрібен. Поки їде інший проміжок, видно
        попередній — тьмяніше, без стрибка розмітки.
      */}
      {board && (
        <div className={cn("grid gap-8 transition-opacity", isPlaceholderData && "opacity-60")}>
          <ChannelOverview board={board} />
          <ChannelVideos videos={board.videos} range={board.range} channel={board.totals} />

          {hasDeep && (
            <>
              <section className="grid gap-3">
                <h2 className="text-lg font-semibold">Звідки приходять</h2>
                <TrafficSources traffic={board.traffic} />
              </section>

              <section className="grid gap-3">
                <h2 className="text-lg font-semibold">Хто дивиться</h2>
                <Audience audience={board.audience} />
              </section>
            </>
          )}
        </div>
      )}
    </>
  );
}
