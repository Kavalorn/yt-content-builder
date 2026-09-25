import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import type { NewsStory } from "@/shared/api";
import { InfoTip, Note } from "@/shared/ui";
import { cn, fmt } from "@/shared/lib";
import { unitsOf, useNewsBoard } from "@/entities/news";
import { WARM } from "@/entities/trend";
import { PlanButton } from "@/features/plan-video";
import { SummaryPreview, SummaryTrigger, useStorySummary } from "@/features/story-summary";
import { StoryMultiplier } from "./parts";

/**
 * Кілька вільних тем — прямо на дошці трендів.
 *
 * Дошка відповідає на питання «що вже зайшло», і відповідь на нього завжди
 * трохи запізніла: щоб відео набрало вчетверо більше за звичайне, його вже
 * мають подивитись. Ця панель — про протилежне: про те, що ще НЕ зняли.
 *
 * Показуємо тільки верхівку й тільки вільне. Повна стрічка з фільтрами живе на
 * власному екрані: заглядати сюди мають між ділом, а не розбиратись.
 */
export function NewsPeek() {
  const { data: board } = useNewsBoard({ status: "open", sort: "heat", limit: 5 });

  if (!board) return <Note>читаю стрічку…</Note>;

  return (
    <div className="grid gap-2">
      {board.channels === 0 && (
        <Note className="text-warning flex items-center gap-1 text-xs">
          Каналів у ніші немає — звіряти нема з чим
          <InfoTip>Тож «ніхто не брався» тут поки що нічого не означає.</InfoTip>
        </Note>
      )}

      {board.stories.length === 0 ? (
        <Note className="text-sm">Вільних тем зараз немає.</Note>
      ) : (
        board.stories.map((story) => <PeekStory key={story.id} story={story} />)
      )}

      <Link
        href="/trends/news"
        className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
      >
        уся стрічка — {board.counts.open} вільних тем
        <ArrowRightIcon className="size-3" />
      </Link>
    </div>
  );
}

/**
 * Одна тема у верхівці: заголовок, звідки, і дві дії — у чернетку й коротко.
 *
 * Картка змісту виїжджає ліворуч, над дошкою: колонка тут вузька, і все, що
 * розгорталось би в ній самій, розтягувало б верхівку на весь екран.
 */
function PeekStory({ story }: { story: NewsStory }) {
  const summary = useStorySummary(story);

  return (
    <SummaryPreview state={summary} side="left">
      <div
        className={cn(
          "-mx-1.5 grid gap-1 rounded-md border-b px-1.5 pb-2 transition-colors last:border-0 last:pb-0",
          summary.open && "bg-accent/40",
        )}
      >
        <a
          href={story.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm leading-snug hover:underline"
        >
          {story.title}
        </a>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-xs">
            {story.sourceTitle} · {fmt.age(story.ageHours)}
            {story.score !== null && ` · ${story.score} ${unitsOf(story.sourceKind).score}`}
          </span>
          {story.outlier !== null && story.outlier >= WARM && <StoryMultiplier story={story} />}
          <span className="ml-auto flex items-center">
            <SummaryTrigger state={summary} label={false} className="px-1.5" />
            <PlanButton title={story.title} source={story.url} variant="ghost" label="" className="px-1.5" />
          </span>
        </div>
      </div>
    </SummaryPreview>
  );
}
