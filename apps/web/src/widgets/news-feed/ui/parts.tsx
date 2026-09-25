import { EyeIcon, EyeOffIcon, MessageSquareIcon } from "lucide-react";
import { Badge, Button } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { NewsSource, NewsStory } from "@/shared/api";
import { unitsOf, useHideStory } from "@/entities/news";
import { Flame, isFiery, TONE_CLASS, toneOf } from "@/entities/trend";
import { PlanButton } from "@/features/plan-video";
import { SummaryTrigger, type StorySummaryState } from "@/features/story-summary";

/**
 * Спільне для двох видів стрічки: списку й щільного списку.
 *
 * Множник фарбується тими самими межами, що й на дошці трендів: «удвічі» й
 * «учетверо» — це та сама думка про те саме число, лише мірило інше — медіана
 * джерела замість медіани каналу.
 */

/** Множник новини. Звичайний RSS балів не дає — тоді й множника немає. */
export function StoryMultiplier({ story, className }: { story: NewsStory; className?: string }) {
  if (story.outlier === null) return null;
  const tone = toneOf(story.outlier);
  return (
    <Badge
      variant="outline"
      className={cn("px-1.5 py-0 font-mono", TONE_CLASS[tone], className)}
      title={unitsOf(story.sourceKind).multiplier}
    >
      {isFiery(tone) && <Flame value={story.outlier} />}
      {fmt.times(story.outlier)}
    </Badge>
  );
}

/** Назва джерела, яка звужує стрічку до нього. */
export function SourceButton({
  story,
  onSource,
  className,
}: {
  story: NewsStory;
  onSource: (sourceId: string) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={cn("hover:text-foreground hover:underline", className)}
      title="лише це джерело"
      onClick={() => onSource(story.sourceId)}
    >
      {story.sourceTitle}
    </button>
  );
}

/** Прибрати зі стрічки або повернути. */
export function HideButton({ story }: { story: NewsStory }) {
  const hide = useHideStory();
  const label = story.hidden ? "повернути у стрічку" : "прибрати зі стрічки";
  return (
    <Button
      variant="ghost"
      size="sm"
      className="px-1.5"
      disabled={hide.isPending}
      title={label}
      aria-label={label}
      onClick={() => hide.mutate({ id: story.id, hidden: !story.hidden })}
    >
      {story.hidden ? <EyeIcon /> : <EyeOffIcon />}
    </Button>
  );
}

/**
 * Дії рядка таблиці — тільки значки: у чернетку, коротко, обговорення, прибрати.
 *
 * На вузькій таблиці обговорення ховається: воно є у звичайному списку, а тут
 * кожен значок забирав би місце в заголовка.
 */
export function StoryActions({ story, summary }: { story: NewsStory; summary: StorySummaryState }) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <PlanButton title={story.title} source={story.url} variant="ghost" label="" className="px-1.5" />
      <SummaryTrigger state={summary} label={false} className="px-1.5" />
      {story.discussion && (
        <Button variant="ghost" size="sm" className="px-1.5 @max-lg:hidden" asChild>
          <a
            href={story.discussion}
            target="_blank"
            rel="noreferrer"
            title="обговорення"
            aria-label="обговорення"
          >
            <MessageSquareIcon />
          </a>
        </Button>
      )}
      <HideButton story={story} />
    </div>
  );
}

/** Відрізки підряд одного джерела — для порядку «за джерелом». */
export function bySource(stories: NewsStory[]): { id: string; title: string; stories: NewsStory[] }[] {
  const groups: { id: string; title: string; stories: NewsStory[] }[] = [];
  for (const story of stories) {
    const last = groups.at(-1);
    if (last?.id === story.sourceId) last.stories.push(story);
    else groups.push({ id: story.sourceId, title: story.sourceTitle, stories: [story] });
  }
  return groups;
}

/** Заголовок групи: джерело і його типовий бал — те, з чим порівнюється кожен множник нижче. */
export function SourceGroupTitle({
  id,
  title,
  sources,
  onSource,
  className,
}: {
  id: string;
  title: string;
  sources: NewsSource[];
  onSource: (sourceId: string) => void;
  className?: string;
}) {
  const source = sources.find((s) => s.id === id);
  const median = source?.median ?? null;
  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <button
        type="button"
        className="text-sm font-medium hover:underline"
        title="лише це джерело"
        onClick={() => onSource(id)}
      >
        {title}
      </button>
      {median !== null && (
        <span className="text-muted-foreground text-xs">
          медіана {fmt.whole(median)} {unitsOf(source?.kind ?? "").base}
        </span>
      )}
    </div>
  );
}
