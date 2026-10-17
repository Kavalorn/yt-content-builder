import { LoaderIcon, ScrollTextIcon, SquareIcon } from "lucide-react";
import type { NewsStory } from "@/shared/api";
import { Button, ErrorNote } from "@/shared/ui";
import { cn } from "@/shared/lib";
import { lacking, useSummarizeAll, useSummarizeAllError } from "../model/summarize-all";

/**
 * «Коротко» для всієї сторінки стрічки — по одній новині, згори вниз.
 *
 * Стоїть над стовпцем, де в кожному рядку своя кнопка «коротко». Число на ній
 * — скільки новин на сторінці ще без змісту чи оцінки; поки черга йде —
 * скільки вже пройдено. Клік посеред черги її зупиняє: поточна доскладеться,
 * наступна не почнеться.
 */
export function SummarizeAllButton({
  stories,
  rateable,
  scope,
  className,
}: {
  stories: NewsStory[];
  /** Чи є в каналу під що оцінювати — інакше бракувати може лише змісту. */
  rateable: boolean;
  /**
   * Сторінка й фільтри стрічки: поки вони ті самі, черга добирає нові новини з
   * неї. `null` — на екрані ще попередня сторінка.
   */
  scope: string | null;
  className?: string;
}) {
  const todo = lacking(stories, rateable);
  const all = useSummarizeAll(scope, todo.map((s) => s.id));

  if (all.running) {
    const hint = all.elsewhere
      ? "черга змістів іде для іншого каналу"
      : all.stopping
        ? "зупиняю — поточна доскладеться"
        : `складаю по черзі: ${all.done} з ${all.total} — зупинити`;
    return (
      <Button
        variant="ghost"
        size="sm"
        className={cn("gap-1", className)}
        disabled={all.elsewhere || all.stopping}
        title={hint}
        aria-label={hint}
        onClick={all.stop}
      >
        <LoaderIcon className="animate-spin" />
        {!all.elsewhere && (
          <span className="font-mono text-xs tabular-nums">
            {all.done}/{all.total}
          </span>
        )}
        {!all.elsewhere && !all.stopping && <SquareIcon className="size-3" />}
      </Button>
    );
  }

  const hint =
    todo.length === 0
      ? "на сторінці все вже складено"
      : `зміст${rateable ? " і оцінка" : ""} для ${todo.length} на сторінці — по одній, без упирання в ліміт`;

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("gap-1", className)}
      disabled={todo.length === 0}
      title={hint}
      aria-label={hint}
      onClick={all.start}
    >
      <ScrollTextIcon className={cn(all.error && "text-destructive")} />
      {todo.length > 0 && <span className="font-mono text-xs tabular-nums">{todo.length}</span>}
    </Button>
  );
}

/** Чому черга стала сама — видно, доки її не запустили знову. */
export function SummarizeAllError() {
  const error = useSummarizeAllError();
  return <ErrorNote error={error && `черга змістів стала: ${error}`} />;
}
