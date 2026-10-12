import { ExternalLinkIcon, MessageSquareIcon, TrendingUpIcon } from "lucide-react";
import { Badge, Button } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import type { NewsStory } from "@/shared/api";
import { isHot, unitsOf } from "@/entities/news";
import { PlanButton } from "@/features/plan-video";
import { SummaryPreview, SummaryTrigger, useStorySummary } from "@/features/story-summary";
import { HideButton, SourceButton, StoryMultiplier } from "./parts";

/**
 * Одна новина як привід зняти відео — звичайний список.
 *
 * Бали показані множником до типового для ЇЇ джерела, а не як є: 239 на
 * Lobsters і 1249 на Hacker News — це «вшестеро більше за звичайне» і «втричі»,
 * і саме в такому порядку вони й мають стояти. Абсолютне число лишилось поруч
 * дрібним — для тих, хто ці спільноти знає.
 *
 * Назва джерела — кнопка: клік лишає у стрічці тільки його.
 *
 * «Коротко» відкриває поруч картку зі змістом статті й оцінкою під канал —
 * поверх сторінки, не розсуваючи стрічку. Оцінку видно й на самій кнопці.
 */
export function StoryCard({
  story,
  onSource,
}: {
  story: NewsStory;
  onSource: (sourceId: string) => void;
}) {
  const summary = useStorySummary(story);

  return (
    <SummaryPreview state={summary} side="right">
      <div
        className={cn(
          "grid gap-1.5 rounded-lg border p-2.5 transition-colors",
          story.hidden ? "opacity-50" : "hover:bg-accent/40",
          summary.open && "border-primary/40 bg-accent/40",
        )}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <StoryMultiplier story={story} />

          {isHot(story) && (
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary"
              title="між двома останніми обходами набирало швидше, ніж у середньому"
            >
              <TrendingUpIcon />
              розганяється
            </Badge>
          )}

          <span className="text-muted-foreground ml-auto text-xs">
            <SourceButton story={story} onSource={onSource} /> · {fmt.age(story.ageHours)}
          </span>
        </div>

        <a
          href={story.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm leading-snug font-medium hover:underline"
        >
          {story.title}
        </a>

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          {story.score !== null && (
            <span className="font-mono">
              {story.score} {unitsOf(story.sourceKind).score}
            </span>
          )}
          {story.comments !== null && (
            <span className="inline-flex items-center gap-1">
              <MessageSquareIcon className="size-3" />
              {story.comments}
            </span>
          )}
          {story.growth !== null && story.growth > 0 && (
            <span className="font-mono">+{Math.round(story.growth)}/год</span>
          )}
          {story.author && <span>{story.author}</span>}
        </div>

        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <PlanButton title={story.title} source={story.url} />

          <SummaryTrigger state={summary} />

          {story.discussion && (
            <Button variant="ghost" size="sm" asChild>
              <a href={story.discussion} target="_blank" rel="noreferrer">
                обговорення <ExternalLinkIcon />
              </a>
            </Button>
          )}

          <span className="ml-auto">
            <HideButton story={story} />
          </span>
        </div>
      </div>
    </SummaryPreview>
  );
}
