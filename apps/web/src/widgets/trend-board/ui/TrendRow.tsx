import { cn, fmt } from "@/shared/lib";
import type { TrendVideo } from "@/shared/api";
import { Actions, ChannelButton, lengthLabel, Multiplier, Rising, Topics, type OnTopic } from "./parts";

/**
 * Відео рядком — звичайний список.
 *
 * Головне число в рядку — не перегляди, а множник до медіани каналу. Перегляди
 * стоять поруч дрібним і не першими навмисно: вони кажуть про розмір каналу, а
 * не про тему, і саме через них будь-яка «дошка трендів» перетворюється на
 * список тих самих трьох мільйонників.
 *
 * Рядок стислий до назви й одного рядка чисел, і це не косметика: список
 * читають згори вниз, порівнюючи множники, а розгонистий рядок змушує на
 * кожному відео заново шукати очима те саме число.
 */
export function TrendRow({
  video,
  onChannel,
  onTopic,
}: {
  video: TrendVideo;
  onChannel: (channelId: string) => void;
  onTopic?: OnTopic;
}) {
  const length = lengthLabel(video);

  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-lg border p-1.5 transition-colors",
        video.hidden ? "opacity-50" : "hover:bg-accent/40",
      )}
    >
      <a
        href={video.url}
        target="_blank"
        rel="noreferrer"
        tabIndex={-1}
        aria-hidden
        className="bg-muted relative aspect-video w-28 shrink-0 self-start overflow-hidden rounded sm:w-40"
      >
        {video.thumb && (
          <img src={video.thumb} alt="" loading="lazy" className="size-full object-cover" />
        )}
        {length && (
          <span className="absolute right-1 bottom-1 rounded bg-black/75 px-1 text-[11px] font-medium text-white tabular-nums">
            {length}
          </span>
        )}
      </a>

      <div className="grid min-w-0 flex-1 grid-cols-1 content-start gap-1">
        <div className="flex items-start gap-2">
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="line-clamp-2 min-w-0 flex-1 text-sm leading-snug font-medium hover:underline"
          >
            {video.title}
          </a>
          <Actions video={video} />
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Multiplier video={video} />
          <Rising video={video} />
          <Topics video={video} onTopic={onTopic} />
          <span className="text-muted-foreground min-w-0 truncate text-xs">
            <ChannelButton video={video} onChannel={onChannel} />
            {" · "}
            {fmt.age(video.ageHours)} · {fmt.count(video.views)} перегл.
            {video.growth !== null && ` · ${fmt.count(Math.round(video.growth))}/год`}
          </span>
        </div>
      </div>
    </div>
  );
}
