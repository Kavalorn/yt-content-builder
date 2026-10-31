import { useEffect, useRef, useState, type ReactNode } from "react";
import { LoaderIcon, PauseIcon, PlayIcon } from "lucide-react";
import { cn, fmt } from "@/shared/lib";
import { claimSound, releaseSound } from "./audio-player";
import { Button } from "./button";
import { Slider } from "./slider";

export type ABTrack = {
  key: string;
  src: string;
  /** Множник гучності 0…1: порівнювані записи грають однаково голосно. */
  gain?: number;
};

/**
 * Кілька записів одного фрагмента під одним повзунком: «до», «після» й далі.
 *
 * Окремі програвачі для порівняння не годяться: поки перемотуєш другий на те
 * саме слово, вухо вже забуло, як звучав перший. Тут зміна `value` міняє звук
 * на тому самому місці й не зупиняючись — різницю чути саме на стику.
 *
 * Звучить завжди один запис; решта стоять на паузі й наздоганяють позицію в
 * мить перемикання. Чим перемикати, вирішує той, хто кличе: кнопки кладуться
 * в `children` — під повзунок.
 */
export function ABPlayer({
  tracks,
  value,
  durationSec = null,
  className,
  children,
}: {
  tracks: ABTrack[];
  /** Ключ запису, що звучить. */
  value: string;
  durationSec?: number | null;
  className?: string;
  children?: ReactNode;
}) {
  const refs = useRef(new Map<string, HTMLAudioElement>());
  // Події паузи й грання приходять і від запису, з якого щойно перемкнулись, —
  // слухаємо лише поточний. Стан React для цього запізнюється на кадр.
  const current = useRef(value);
  const scrubbing = useRef(false);
  /**
   * Файл запису, що звучить, оновили (той самий варіант, перерахований з іншими
   * налаштуваннями): новий має стати на те ж місце й грати далі. Елемент при
   * зміні `src` скидається на нуль і стає на паузу, тож позицію й стан беремо
   * ще до того — під час рендеру, поки DOM старий.
   */
  const resume = useRef<{ at: number; play: boolean } | null>(null);
  const srcs = useRef(new Map<string, string>());
  const prevSrc = srcs.current.get(value);
  const nextSrc = tracks.find((t) => t.key === value)?.src;
  if (prevSrc && nextSrc && prevSrc !== nextSrc && !resume.current) {
    const el = refs.current.get(value);
    if (el) resume.current = { at: el.currentTime, play: !el.paused };
  }
  srcs.current = new Map(tracks.map((t) => [t.key, t.src]));
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [total, setTotal] = useState(durationSec ?? 0);

  useEffect(() => {
    const els = refs.current;
    return () => els.forEach(releaseSound);
  }, []);

  // Гучність — властивість елемента, не атрибут розмітки: ставиться руками.
  useEffect(() => {
    for (const t of tracks) {
      const el = refs.current.get(t.key);
      if (el) el.volume = Math.min(1, Math.max(0, t.gain ?? 1));
    }
  }, [tracks]);

  // Перемикання: новий запис стає на місце старого й грає далі, якщо той грав.
  useEffect(() => {
    const from = refs.current.get(current.current);
    const to = refs.current.get(value);
    current.current = value;
    if (!to || from === to) return;

    const at = from?.currentTime ?? time;
    const wasPlaying = from ? !from.paused : false;
    try {
      to.currentTime = at;
    } catch {
      /* ще не відкритий — браузер стрибне, щойно довантажить */
    }
    from?.pause();
    if (wasPlaying) {
      claimSound(to);
      void to.play().catch(() => setLoading(false));
    }
    // Позиція тут лише читається в мить перемикання — від неї перемикання не залежить.
  }, [value]);

  const el = () => refs.current.get(current.current) ?? null;
  const active = (target: EventTarget) => target === el();

  const toggle = () => {
    const now = el();
    if (!now) return;
    if (now.paused) {
      claimSound(now);
      setLoading(true);
      void now.play().catch(() => setLoading(false));
    } else {
      now.pause();
      setLoading(false);
    }
  };

  const commit = () => {
    const now = el();
    if (!now || !scrubbing.current) return;
    scrubbing.current = false;
    try {
      now.currentTime = time;
    } catch {
      /* див. вище */
    }
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-center gap-2.5">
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
          step={0.1}
          value={[Math.min(time, total || 1)]}
          onValueChange={([next]) => {
            if (!total) return;
            scrubbing.current = true;
            setTime(Math.max(0, Math.min(total, next ?? 0)));
          }}
          onValueCommit={commit}
          aria-label="перемотка"
        />

        <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">
          {fmt.clock(time)}
          <span className="opacity-60"> / {total ? fmt.clock(total) : "—"}</span>
        </span>
      </div>

      {children}

      {tracks.map((t) => (
        <audio
          key={t.key}
          ref={(node) => {
            if (node) refs.current.set(t.key, node);
            else refs.current.delete(t.key);
          }}
          src={t.src}
          preload="metadata"
          onPlay={(e) => active(e.currentTarget) && setPlaying(true)}
          onPause={(e) => active(e.currentTarget) && setPlaying(false)}
          onWaiting={(e) => active(e.currentTarget) && setLoading(true)}
          onPlaying={(e) => active(e.currentTarget) && setLoading(false)}
          onTimeUpdate={(e) => {
            if (active(e.currentTarget) && !scrubbing.current) setTime(e.currentTarget.currentTime);
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setTotal((was) => Math.max(was, d));
            const back = resume.current;
            if (back && active(e.currentTarget)) {
              resume.current = null;
              e.currentTarget.currentTime = back.at;
              if (back.play) {
                claimSound(e.currentTarget);
                void e.currentTarget.play().catch(() => setLoading(false));
              }
            }
          }}
          onEnded={(e) => active(e.currentTarget) && setPlaying(false)}
        />
      ))}
    </div>
  );
}
