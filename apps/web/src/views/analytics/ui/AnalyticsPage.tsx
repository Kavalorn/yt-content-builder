"use client";

import Link from "next/link";
import { RefreshCwIcon } from "lucide-react";
import { useAnalytics, useChannelSweep } from "@/entities/analytics";
import { ChannelLabel } from "@/entities/youtube";
import { fmt } from "@/shared/lib";
import { Button, ErrorNote, Note, Skeleton } from "@/shared/ui";
import { ChannelPulse } from "@/widgets/channel-pulse";
import { ChannelVideos } from "@/widgets/channel-videos";

/**
 * Аналітика каналу.
 *
 * Що вийшло з того, що ми випустили. Питання це не те саме, що в розвідки: там
 * дивляться на чужі канали й питають «що зараз заходить», тут — на свій і назад.
 *
 * Сторінка нічого не тягне з YouTube, відкриваючись: вона показує те, що вже
 * зібрав обхід. Оновлення лишилось кнопкою, бо воно витрачає квоту — ту саму, з
 * якої вивантажуються відео, і випадково витратити її на перезавантаження
 * сторінки було б неприємно.
 *
 * ЧОГО ТУТ ПОКИ НЕМАЄ. CTR мініатюр, часу перегляду, утримання й джерел
 * трафіку: усе це віддає окремий аналітичний API YouTube, на який потрібна
 * окрема згода каналу. Числа, які тут є, доступні з тією згодою, що вже видана.
 */
export function AnalyticsPage() {
  const { data: board, isPending, error } = useAnalytics();
  const sweep = useChannelSweep();

  const running = board?.sweep.running || sweep.isPending;
  const channel = board?.channel ?? null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Аналітика</h2>

        {channel && (
          <a href={channel.url} target="_blank" rel="noreferrer" className="hover:opacity-80">
            <ChannelLabel channel={channel} size="sm" />
          </a>
        )}

        {board?.sweep.at && (
          <span className="text-muted-foreground text-xs">
            знято {fmt.stamp(board.sweep.at)}
          </span>
        )}

        <Button
          className="ml-auto"
          variant="outline"
          size="sm"
          disabled={running || !board?.ready}
          onClick={() => sweep.mutate(channel?.id ?? null)}
        >
          <RefreshCwIcon className={running ? "animate-spin" : undefined} />
          {running ? "знімаю числа…" : "оновити"}
        </Button>
      </div>

      <ErrorNote error={error} />
      <ErrorNote error={sweep.error} />

      {isPending && <Skeleton className="h-40 w-full" />}

      {board && !board.ready && (
        <Note>
          {board.note} —{" "}
          <Link className="text-primary hover:underline" href="/settings#channels">
            Налаштування
          </Link>
        </Note>
      )}

      {board?.ready && board.note && <Note>{board.note}</Note>}

      {/*
        Числа показуються й тоді, коли згода каналу вже не діє: зібране нікуди
        не ділось, і дивитись на нього ключ не потрібен. Не можна лише зняти
        нові — це й каже примітка вище.
      */}
      {board && board.sweep.at !== null && (
        <>
          <ChannelPulse board={board} />
          <ChannelVideos videos={board.videos} />
        </>
      )}
    </>
  );
}
