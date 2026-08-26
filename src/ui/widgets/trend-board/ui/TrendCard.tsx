import { EyeOffIcon, EyeIcon, ExternalLinkIcon, FlameIcon, TrendingUpIcon } from "lucide-react";
import { Badge, Button } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { TrendVideo } from "@/shared/api";
import { isAccelerating, TONE_CLASS, toneOf, useHideVideo } from "@/entities/trend";
import { PlanButton } from "@/features/plan-video";

/**
 * Одне чуже відео як привід зняти своє.
 *
 * Головне число в рядку — не перегляди, а множник до медіани каналу. Перегляди
 * стоять поруч дрібним і не першими навмисно: вони кажуть про розмір каналу, а
 * не про тему, і саме через них будь-яка «дошка трендів» перетворюється на
 * список тих самих трьох мільйонників.
 *
 * Картка стисла до трьох рядків, і це не косметика: дошку читають згори вниз,
 * порівнюючи множники, а розгонистий рядок змушує на кожному відео заново
 * шукати очима те саме число. Тому все, що не назва, з'їхало в один рядок
 * дрібним, а дії стали значками праворуч від назви — вони потрібні на одному
 * відео з двадцяти, і місця під підписи не варті.
 *
 * «Розганяється» лишився окремим значком: він рахується з різниці двох обходів,
 * тобто буває не завжди, і мовчазна риска в спільному рядку читалась би як
 * «не розганяється», хоч насправді означає «ще не міряли».
 */
export function TrendCard({ video }: { video: TrendVideo }) {
  const hide = useHideVideo();
  const tone = toneOf(video.outlier);

  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-lg border p-1.5 transition-colors",
        video.hidden ? "opacity-50" : "hover:bg-accent/40",
      )}
    >
      {video.thumb && (
        <a href={video.url} target="_blank" rel="noreferrer" className="shrink-0">
          <img
            src={video.thumb}
            alt=""
            loading="lazy"
            className="aspect-video w-24 rounded object-cover sm:w-32"
          />
        </a>
      )}

      <div className="grid min-w-0 flex-1 content-start gap-1">
        <div className="flex items-start gap-2">
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="line-clamp-2 min-w-0 flex-1 text-sm leading-snug font-medium hover:underline"
          >
            {video.title}
          </a>

          <div className="flex shrink-0 items-center gap-0.5">
            {/* Тільки значок: підпис «Зробити відео» з'їдав пів рядка на кожній
                картці заради дії, яка трапляється на одній із двадцяти. */}
            <PlanButton
              title={video.title}
              source={video.url}
              variant="ghost"
              label=""
              className="px-1.5"
            />

            <Button variant="ghost" size="sm" className="px-1.5" asChild title="відкрити на YouTube">
              <a href={video.url} target="_blank" rel="noreferrer">
                <ExternalLinkIcon />
              </a>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="px-1.5"
              disabled={hide.isPending}
              title={video.hidden ? "повернути на дошку" : "прибрати з дошки"}
              onClick={() => hide.mutate({ id: video.id, hidden: !video.hidden })}
            >
              {video.hidden ? <EyeIcon /> : <EyeOffIcon />}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Badge
            variant="outline"
            className={cn("px-1.5 py-0 font-mono", TONE_CLASS[tone])}
            title={
              video.outlier === null
                ? "у каналу ще замало дозрілих відео, щоб знати його звичайний рівень"
                : "у скільки разів більше за типове відео цього ж каналу"
            }
          >
            {tone === "hot" && <FlameIcon />}
            {video.outlier === null ? "немає бази" : fmt.times(video.outlier)}
          </Badge>

          {isAccelerating(video) && (
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary px-1.5 py-0"
              title="між двома останніми обходами набирало швидше, ніж у середньому за життя"
            >
              <TrendingUpIcon />
              розганяється
            </Badge>
          )}

          <span className="text-muted-foreground truncate text-xs">
            {video.channelTitle} · {fmt.age(video.ageHours)} · {fmt.count(video.views)}
            {video.growth !== null && ` · ${fmt.count(Math.round(video.growth))}/год`}
            {video.isShort && " · шортс"}
          </span>
        </div>
      </div>
    </div>
  );
}
