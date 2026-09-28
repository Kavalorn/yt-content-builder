import { TrendingUpIcon } from "lucide-react";
import { cn, fmt } from "@/shared/lib";
import type { TrendVideo } from "@/shared/api";
import { Flame, isAccelerating, isFiery, TONE_SOLID, toneOf } from "@/entities/trend";
import { Actions, ChannelButton, lengthLabel, multiplierTitle, Topics, type OnTopic } from "./parts";

/**
 * Відео плиткою — для сітки.
 *
 * Велика мініатюра, як на самому YouTube: з чужого вдалого відео вчаться
 * насамперед упаковки — кадру й назви, — а на мініатюрі завбільшки з ніготь її
 * не видно. Числа лежать на самому кадрі, кожне у своєму куті: множник до
 * медіани каналу — вгорі, швидкість між обходами й тривалість — унизу. Кут той
 * самий на кожній плитці, тож сітку порівнюють поглядом, не читаючи рядків.
 *
 * Швидкість рахується з різниці двох обходів, тобто буває не завжди, — і тоді
 * її значка просто немає: мовчазна риска читалась би як «стоїть», хоч
 * насправді означає «ще не міряли». Коли відео набирає швидше, ніж за життя,
 * значок світиться й отримує стрілку.
 */
export function TrendTile({
  video,
  onChannel,
  onTopic,
}: {
  video: TrendVideo;
  onChannel: (channelId: string) => void;
  onTopic?: OnTopic;
}) {
  const tone = toneOf(video.outlier);
  const rising = isAccelerating(video);
  const length = lengthLabel(video);

  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-lg border p-1.5 transition-colors sm:flex-col sm:gap-0 sm:overflow-hidden sm:p-0",
        video.hidden ? "opacity-50" : "hover:bg-accent/40",
      )}
    >
      <div className="bg-muted relative aspect-video w-36 shrink-0 overflow-hidden rounded sm:w-full sm:rounded-none">
        {/* Друге посилання на те саме відео — лише для миші: клавіатурі й
            читачеві екрана вистачає назви. */}
        <a href={video.url} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden>
          {video.thumb && (
            <img src={video.thumb} alt="" loading="lazy" className="size-full object-cover" />
          )}
        </a>

        <span
          className={cn(
            "absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-xs font-semibold",
            TONE_SOLID[tone],
          )}
          title={multiplierTitle(video)}
        >
          {isFiery(tone) && video.outlier !== null && <Flame value={video.outlier} className="size-3" />}
          {video.outlier === null ? "без бази" : fmt.times(video.outlier)}
        </span>

        {video.growth !== null && (
          <span
            className={cn(
              "absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 rounded px-1 text-[11px] font-medium tabular-nums",
              rising ? "bg-primary text-primary-foreground" : "bg-black/75 text-white",
            )}
            title={
              rising
                ? "розганяється: між двома останніми обходами набирало швидше, ніж за життя"
                : "переглядів за годину між двома останніми обходами"
            }
          >
            {rising && <TrendingUpIcon className="size-3" />}
            {fmt.count(Math.round(video.growth))}/год
          </span>
        )}

        {length && (
          <span className="absolute right-1.5 bottom-1.5 rounded bg-black/75 px-1 text-[11px] font-medium text-white tabular-nums">
            {length}
          </span>
        )}
      </div>

      {/* `grid-cols-1` — це `minmax(0, 1fr)`: без нього колонка сітки росте до
          повної довжини рядка під назвою, і значки дій вилазять за плитку. */}
      <div className="grid min-w-0 flex-1 grid-cols-1 content-start gap-1 sm:p-2.5">
        <a
          href={video.url}
          target="_blank"
          rel="noreferrer"
          className="line-clamp-2 text-sm leading-snug font-medium hover:underline"
        >
          {video.title}
        </a>

        {video.topics.length > 0 && (
          <div className="flex flex-wrap gap-1">
            <Topics video={video} onTopic={onTopic} />
          </div>
        )}

        <div className="flex items-center gap-1">
          <div className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
            <ChannelButton video={video} onChannel={onChannel} />
            {" · "}
            {fmt.age(video.ageHours)} · {fmt.count(video.views)} перегл.
          </div>
          <Actions video={video} />
        </div>
      </div>
    </div>
  );
}
