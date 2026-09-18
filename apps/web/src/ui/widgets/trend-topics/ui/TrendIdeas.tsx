import { WandSparklesIcon } from "lucide-react";
import { Button, ErrorNote, Note } from "@/shared/ui";
import type { TrendBoard } from "@/shared/api";
import { useTrendIdeas } from "@/entities/trend";
import { PlanButton } from "@/features/plan-video";

/**
 * Необов'язковий останній крок: назвати теми словами.
 *
 * Усе, що вище на цій сторінці, порахували арифметикою — відхилення від
 * медіани, швидкість між обходами, повторювані фрази. Модель тут не рахує й
 * нічого не вирішує: вона читає той самий список і пропонує формулювання.
 *
 * Через це вона й вимкнена типово, і працює тільки натисканням. Дошка має
 * лишатись корисною на вичерпаних лімітах Anthropic, без інтернету до них і в
 * людини, яка взагалі не хоче платити за виклик щоразу, коли просто заглядає
 * подивитись, що там у ніші.
 *
 * Поле «звідки це» в кожній ідеї — не прикраса: без нього пропозиція моделі
 * нічим не відрізняється від вигаданої з голови, а перевірити її нема по чому.
 */
export function TrendIdeas({ board }: { board: TrendBoard }) {
  const ideas = useTrendIdeas();

  if (!board.ideas) {
    return (
      <Note className="text-sm">
        Крок із моделлю вимкнено. Уся дошка вище рахується без неї — увімкнути можна в{" "}
        <code className="font-mono text-xs">config.json</code>, розділ{" "}
        <code className="font-mono text-xs">trends.ideas.enabled</code>.
      </Note>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={ideas.isPending || board.videos.length === 0}
          onClick={() => ideas.mutate({ count: 6, days: board.window.days })}
        >
          <WandSparklesIcon />
          {ideas.isPending ? "думає…" : ideas.data ? "Ще раз" : "Запропонувати теми"}
        </Button>
        <span className="text-muted-foreground text-xs">один виклик, за верхніми відео дошки</span>
      </div>

      <ErrorNote error={ideas.error} />

      {ideas.data?.length === 0 && (
        <Note className="text-sm">Модель нічого не запропонувала — матеріалу поки замало.</Note>
      )}

      {ideas.data?.map((idea) => (
        <div key={idea.title} className="grid gap-1.5 rounded-lg border p-2.5">
          <b className="text-sm leading-snug">{idea.title}</b>
          <Note className="text-xs">{idea.angle}</Note>
          {idea.why && <Note className="text-xs italic">звідки це: {idea.why}</Note>}
          <PlanButton title={idea.title} className="mt-0.5 justify-self-start" />
        </div>
      ))}
    </div>
  );
}
