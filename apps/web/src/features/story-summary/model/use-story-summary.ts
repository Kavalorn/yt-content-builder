import { useEffect, useState } from "react";
import type { NewsStory, StorySummaryError } from "@/shared/api";
import { useSummarizeStory } from "@/entities/news";
import { useActiveChannel } from "@/entities/youtube";
import { fitIncomplete } from "./fit";
import { useBatchMark, useBatchStartedAt } from "./summarize-all";

/**
 * Короткий зміст однієї новини й оцінка під канал: відкрито чи ні, що готове,
 * що ще складається.
 *
 * Відкриття картки саме вирішує, чи кликати модель. Немає змісту — складаємо
 * зміст разом з оцінкою. Зміст є, а оцінки під цей канал немає (відкрили в
 * стрічці іншого каналу, переписали нішу) — лише оцінку, це дешево. Є все —
 * просто показуємо, моделі це нічого не коштує.
 *
 * Невдала спроба лежить на сервері, доки наступна не вдасться, — її видно й
 * після перезавантаження. Картка з такою помилкою модель сама не кличе: інакше
 * помилку не встигли б прочитати. Далі — кнопкою «ще раз».
 *
 * Новину може складати й черга всієї сторінки — тоді рядок крутиться так само,
 * як від власної кнопки, а поки черга до нього не дійшла — чекає.
 */
export function useStorySummary(story: NewsStory) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"summary" | "model">("summary");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const run = useSummarizeStory();
  const { active: owner } = useActiveChannel();
  const mark = useBatchMark(story.id);
  const batchStartedAt = useBatchStartedAt();
  const batched = mark === "current";

  // Щойно складене новіше за те, що приїхало зі стрічкою: її перепитують не одразу.
  // Черга взяла новину — власна давніша спроба (і її відмова) вже не про те, що буде.
  const { reset } = run;
  useEffect(() => {
    if (batched) reset();
  }, [batched, reset]);

  const digest = run.data;
  const summary = digest?.summary ?? story.summary;
  const fit = digest ? digest.fit : story.fit;
  const fitNote = digest?.fitNote ?? (owner ? null : "каналу немає — оцінювати нема під що");
  // Щойно отримана відмова свіжіша за збережену; щойно вдала спроба її знімає.
  const error: StorySummaryError | null =
    batched || run.isPending || run.isSuccess
      ? null
      : run.error
        ? { message: run.error.message, at: startedAt ?? 0 }
        : story.summaryError;

  const start = (force: boolean) => {
    setStartedAt(Date.now());
    run.mutate({ id: story.id, force });
  };

  return {
    open,
    view,
    summary,
    fit,
    fitNote,
    busy: run.isPending || batched,
    /** Чекає своєї черги на всю сторінку. */
    queued: mark === "queued",
    error,
    /** Коли почали складати — щоб показати, скільки вже триває. */
    startedAt: batched ? batchStartedAt : startedAt,
    setView,
    setOpen: (next: boolean) => {
      setOpen(next);
      if (!next) {
        setView("summary");
        return;
      }
      // Оцінка без вірусності чи доступності (зроблена ще до них) — дорахувати.
      // Але раз: щойно отримана відповідь без них уже сказала своє, далі — «заново».
      const missing = !summary || (!fit && !fitNote) || (fitIncomplete(fit) && !digest);
      if (missing && !run.isPending && !batched && !error) start(false);
    },
    /** Дорахувати те, чого бракує, — після відмови. Готове не перескладається. */
    retry: () => start(false),
    /** Скласти заново — поточною моделлю, і зміст, і оцінку. */
    redo: () => start(true),
  };
}

export type StorySummaryState = ReturnType<typeof useStorySummary>;
