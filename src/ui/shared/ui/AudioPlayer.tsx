import { useEffect, useRef, useState } from "react";
import { cx, fmt } from "../lib";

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
    return () => {
      if (sounding === ref.current) sounding = null;
    };
  }, []);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      if (sounding && sounding !== el) sounding.pause();
      sounding = el;
      setLoading(true);
      void el.play().catch(() => setLoading(false));
    } else {
      el.pause();
      setLoading(false);
    }
  };

  const scrub = (share: number) => {
    if (!total) return;
    scrubbing.current = true;
    setTime(Math.max(0, Math.min(total, share * total)));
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

  const share = total > 0 ? Math.min(1, time / total) : 0;

  return (
    <div className={cx("aplayer", playing && "playing", loading && "loading", className)}>
      <button className="aplayer-btn" onClick={toggle} title={playing ? "пауза" : "слухати"}>
        {playing ? (
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden>
            <rect x="1.5" y="1" width="3" height="10" rx="1" fill="currentColor" />
            <rect x="7.5" y="1" width="3" height="10" rx="1" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden>
            <path d="M2.5 1.2 10.5 6l-8 4.8z" fill="currentColor" />
          </svg>
        )}
      </button>

      <input
        className="seek"
        type="range"
        min={0}
        max={1000}
        value={Math.round(share * 1000)}
        style={{ "--fill": `${share * 100}%` } as React.CSSProperties}
        onChange={(e) => scrub(Number(e.target.value) / 1000)}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
        aria-label="перемотка"
      />

      <span className="aplayer-time">
        {fmt.clock(time)}
        <span className="aplayer-total"> / {total ? fmt.clock(total) : "—"}</span>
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
