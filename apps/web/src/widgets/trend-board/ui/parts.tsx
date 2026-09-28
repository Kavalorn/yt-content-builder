import { EyeIcon, EyeOffIcon, TrendingUpIcon } from "lucide-react";
import { Badge, Button } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { TopicMark, TrendChannel, TrendVideo } from "@/shared/api";
import { TopicChip } from "@/entities/interest";
import { Flame, isAccelerating, isFiery, TONE_CLASS, toneOf, useHideVideo } from "@/entities/trend";
import { PlanButton } from "@/features/plan-video";

/**
 * Спільне для трьох видів дошки: сітки, списку й щільного списку.
 *
 * Вид міняє лише компонування. Число, колір і дія мусять бути тими самими в
 * кожному — інакше, перемкнувши вид, людина бачила б не ту саму дошку інакше,
 * а іншу дошку.
 */

/** `12:34`, `1:02:15` — як під кадром на YouTube. */
export function length(sec: number): string {
  const hours = Math.floor(sec / 3600);
  const rest = fmt.clock(sec % 3600);
  return hours ? `${hours}:${rest.padStart(5, "0")}` : rest;
}

/** Тривалість або «шортс». `null` — довжини не знаємо. */
export const lengthLabel = (video: TrendVideo): string | null =>
  video.isShort ? "шортс" : video.durationSec > 0 ? length(video.durationSec) : null;

export const multiplierTitle = (video: TrendVideo) =>
  video.outlier === null
    ? "у каналу ще замало дозрілих відео, щоб знати його звичайний рівень"
    : "у скільки разів більше за типове відео цього ж каналу";

/** Множник у рядку — м'яким значком на тлі картки. */
export function Multiplier({ video, className }: { video: TrendVideo; className?: string }) {
  const tone = toneOf(video.outlier);
  return (
    <Badge
      variant="outline"
      className={cn("px-1.5 py-0 font-mono", TONE_CLASS[tone], className)}
      title={multiplierTitle(video)}
    >
      {isFiery(tone) && video.outlier !== null && <Flame value={video.outlier} />}
      {video.outlier === null ? "немає бази" : fmt.times(video.outlier)}
    </Badge>
  );
}

/** «Розганяється» — лише коли справді так; інакше значка немає зовсім. */
export function Rising({ video }: { video: TrendVideo }) {
  if (!isAccelerating(video)) return null;
  return (
    <Badge
      variant="outline"
      className="border-primary/30 bg-primary/10 text-primary px-1.5 py-0"
      title="між двома останніми обходами набирало швидше, ніж у середньому за життя"
    >
      <TrendingUpIcon />
      розганяється
    </Badge>
  );
}

/** Відкрити тему на графіку інтересу. */
export type OnTopic = (mark: TopicMark) => void;

/**
 * Теми зі списку інтересу, згадані в назві, — з тим, як вони зараз ідуть.
 *
 * Множник каже, що відео зайшло; позначка теми — чи росте те, про що воно.
 * Разом це різниця між «вистрілило разово» і «тема набирає, ще встигнемо».
 */
export function Topics({ video, onTopic }: { video: TrendVideo; onTopic?: OnTopic }) {
  return video.topics.map((mark) => (
    <TopicChip
      key={mark.id}
      title={mark.title}
      momentum={mark}
      source={mark.source}
      onClick={onTopic ? () => onTopic(mark) : undefined}
    />
  ));
}

/** Назва каналу, яка звужує дошку до нього. */
export function ChannelButton({
  video,
  onChannel,
  className,
}: {
  video: TrendVideo;
  onChannel: (channelId: string) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={cn("hover:text-foreground hover:underline", className)}
      title="лише відео цього каналу"
      onClick={() => onChannel(video.channelId)}
    >
      {video.channelTitle}
    </button>
  );
}

/**
 * Дві дії відео: у чернетку й прибрати з дошки.
 *
 * Тільки значки: підписи з'їдали б пів рядка на кожному відео заради дій, які
 * трапляються на одному з двадцяти.
 */
export function Actions({ video }: { video: TrendVideo }) {
  const hide = useHideVideo();
  const label = video.hidden ? "повернути на дошку" : "прибрати з дошки";

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <PlanButton title={video.title} source={video.url} variant="ghost" label="" className="px-1.5" />
      <Button
        variant="ghost"
        size="sm"
        className="px-1.5"
        disabled={hide.isPending}
        title={label}
        aria-label={label}
        onClick={() => hide.mutate({ id: video.id, hidden: !video.hidden })}
      >
        {video.hidden ? <EyeIcon /> : <EyeOffIcon />}
      </Button>
    </div>
  );
}

/**
 * Відрізки підряд одного каналу — для порядку «за каналом».
 *
 * Групи рахуються по сторінці, а не по всій вибірці: канал, що не вліз, просто
 * продовжиться заголовком на наступній.
 */
export function byChannel(videos: TrendVideo[]): { id: string; title: string; videos: TrendVideo[] }[] {
  const groups: { id: string; title: string; videos: TrendVideo[] }[] = [];
  for (const video of videos) {
    const last = groups.at(-1);
    if (last?.id === video.channelId) last.videos.push(video);
    else groups.push({ id: video.channelId, title: video.channelTitle, videos: [video] });
  }
  return groups;
}

/** Заголовок групи: канал і його звичайний рівень — те, з чим порівнюється кожен множник нижче. */
export function GroupTitle({
  id,
  title,
  channels,
  onChannel,
  className,
}: {
  id: string;
  title: string;
  channels: TrendChannel[];
  onChannel: (channelId: string) => void;
  className?: string;
}) {
  const median = channels.find((c) => c.id === id)?.median ?? null;
  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <button
        type="button"
        className="text-sm font-medium hover:underline"
        title="лише відео цього каналу"
        onClick={() => onChannel(id)}
      >
        {title}
      </button>
      {median !== null && (
        <span className="text-muted-foreground text-xs">медіана {fmt.count(median)}</span>
      )}
    </div>
  );
}
