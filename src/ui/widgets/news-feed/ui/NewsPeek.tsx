import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, FlameIcon } from "lucide-react";
import { Badge, Note } from "@/shared/ui";
import { fmt } from "@/shared/lib";
import { useNewsBoard } from "@/entities/news";
import { PlanButton } from "@/features/plan-video";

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
        <Note className="text-warning text-xs">
          Каналів у ніші немає, тож «ніхто не брався» тут поки що нічого не означає — звіряти
          нема з чим.
        </Note>
      )}

      {board.stories.length === 0 ? (
        <Note className="text-sm">Вільних тем зараз немає.</Note>
      ) : (
        board.stories.map((story) => (
          <div key={story.id} className="grid gap-1 border-b pb-2 last:border-0 last:pb-0">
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
                {story.score !== null && ` · ${story.score} балів`}
              </span>
              {story.outlier !== null && story.outlier >= 2 && (
                <Badge variant="outline" className="border-success/30 text-success font-mono">
                  <FlameIcon />
                  {fmt.times(story.outlier)}
                </Badge>
              )}
              <PlanButton
                title={story.title}
                source={story.url}
                variant="ghost"
                label="взяти"
                className="ml-auto"
              />
            </div>
          </div>
        ))
      )}

      <Link
        to="/trends/news"
        className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
      >
        уся стрічка — {board.counts.open} вільних тем
        <ArrowRightIcon className="size-3" />
      </Link>
    </div>
  );
}
