import type { Step } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Button, ErrorNote, Note } from "@/shared/ui";
import { STEP_TITLES } from "@/entities/step";
import { useApproveStep } from "@/entities/job";

/**
 * Дозвіл на запуск дорогого кроку.
 *
 * Показувати тут нема чого — роботи ще не було. Є тільки її ціна, і саме вона
 * має стояти на кнопці: рендер тримає відеокарту годину, і людина мусить
 * бачити це число ДО того, як натисне, а не дізнатись через годину.
 *
 * Прогноз береться з медіани минулих прогонів, перерахованої на довжину саме
 * цього відео; якщо прогонів ще не було, кнопка просто не обіцяє нічого.
 */
export function StartBar({
  jobId,
  step,
  estimateSec,
}: {
  jobId: string;
  step: Step;
  estimateSec?: number | null;
}) {
  const approve = useApproveStep(jobId);
  const title = STEP_TITLES[step.key];

  return (
    <div className="continue start-gate">
      <Note>
        Крок стоїть у режимі «підтвердити» й сам не почнеться.
        {estimateSec ? ` За минулими прогонами це приблизно ${fmt.span(estimateSec)}.` : ""}
      </Note>

      <div className="row">
        <Button
          disabled={approve.isPending}
          onClick={() => approve.mutate({ step: step.key })}
        >
          {approve.isPending
            ? "запускаю…"
            : `Запустити «${title}»${estimateSec ? ` — ~${fmt.span(estimateSec)}` : ""}`}
        </Button>
      </div>

      <ErrorNote error={approve.error} />
    </div>
  );
}
