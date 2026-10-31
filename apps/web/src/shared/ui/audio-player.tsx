import { useEffect, useRef, useState } from "react";
import { LoaderIcon, PauseIcon, PlayIcon } from "lucide-react";
import { cn, fmt } from "@/shared/lib";
import { Button } from "./button";
import { Slider } from "./slider";

/**
 * Програвач для довгих файлів.
 *
 * Рідний `<audio controls>` тут не годиться з двох причин. Він виглядає як
 * чужий сірий віджет посеред темної панелі — але головне, у списку його
 * повзунок стискається до двохсот пікселів, а треки тут по двадцять хвилин:
 * один піксель — це шість секунд, перемотати неможливо.
 *
 * Тривалість приходить ззовні, з каталогу: файли важать по чотириста мегабайт,
 * і тягнути метадані двадцяти треків заради написів «18:31» означало б чекати
 * хвилину на відкриття сторінки. Сам звук починає вантажитись лише на «play» —
 * діапазонні запити сервер віддає, тож перемотка не чекає повного файлу.
 */

// Двадцять хвилин музики й початок наступного треку поверх — не те, чого
// хочуть, натискаючи «play» у сусідньому рядку. Тому звучить рівно один.
let sounding: HTMLAudioElement | null = null;

/** Цей програвач зараз звучить — сусід, що грав, замовкає. */
export function claimSound(el: HTMLAudioElement): void {
  if (sounding && sounding !== el) sounding.pause();
  sounding = el;
}

export function releaseSound(el: HTMLAudioElement | null): void {
  if (sounding === el) sounding = null;
}

export function AudioPlayer({
  src,
  durationSec = null,
  className,
}: {
  src: string;
  durationSec?: number | null;
  className?: string;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  // Поки тягнуть повзунок, `currentTime` не чіпаємо: кожна зміна — це новий
  // діапазонний запит на файл у чотириста мегабайт, а їх за одне перетягування
  // набігло б сотні. Стрибок робимо один раз, коли повзунок відпустили.
  const scrubbing = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [total, setTotal] = useState(durationSec ?? 0);

  useEffect(() => {
    const el = ref.current;
    return () => releaseSound(el);
  }, []);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      claimSound(el);
      setLoading(true);
      void el.play().catch(() => setLoading(false));
    } else {
      el.pause();
      setLoading(false);
    }
  };

  const scrub = (seconds: number) => {
    if (!total) return;
    scrubbing.current = true;
    setTime(Math.max(0, Math.min(total, seconds)));
  };

  const commit = () => {
    const el = ref.current;
    if (!el || !scrubbing.current) return;
    scrubbing.current = false;
    try {
      el.currentTime = time;
    } catch {
      /* трек ще не відкрито — браузер довантажить і стрибне сам */
    }
  };

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Button
        size="icon-sm"
        variant={playing ? "default" : "secondary"}
        onClick={toggle}
        title={playing ? "пауза" : "слухати"}
      >
        {loading && !playing ? (
          <LoaderIcon className="size-3.5 animate-spin" />
        ) : playing ? (
          <PauseIcon className="size-3.5 fill-current" />
        ) : (
          <PlayIcon className="size-3.5 fill-current" />
        )}
      </Button>

      <Slider
        className="min-w-24 flex-1"
        min={0}
        max={total || 1}
        step={1}
        value={[Math.min(time, total || 1)]}
        onValueChange={([next]) => scrub(next ?? 0)}
        onValueCommit={commit}
        aria-label="перемотка"
      />

      <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">
        {fmt.clock(time)}
        <span className="opacity-60"> / {total ? fmt.clock(total) : "—"}</span>
      </span>

      <audio
        ref={ref}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onTimeUpdate={(e) => {
          if (!scrubbing.current) setTime(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setTotal(d);
        }}
        onEnded={() => setPlaying(false)}
      />
    </div>
  );
}
