import type { Step, StepMode } from "@/shared/api";
import { Button, SegmentedControl } from "@/shared/ui";
import { useRetryStep, useSetStepMode, useStopStep } from "@/entities/job";

const MODE_OPTIONS: { value: StepMode; label: string }[] = [
  { value: "auto", label: "авто" },
  { value: "confirm", label: "підтвердити" },
];

/**
 * Керування одним кроком: пауза перед наступним, обрив і перезапуск.
 *
 * Перезапуск доступний і для готового кроку — саме так переписують сценарій,
 * який не сподобався.
 *
 * «Зупинити» стоїть окремо від зупинки задачі в шапці навмисно. Там спиняють
 * усе відео, тут — одну роботу, що пішла не так: зависла озвучка, рендер із
 * поламаною сценою. Крок після цього лишається з поміткою й кнопкою поруч, тож
 * «обірвати й перезапустити» — це два натискання в одному рядку, а не похід
 * у шапку й назад.
 */
export function StepControls({ jobId, step }: { jobId: string; step: Step }) {
  const setMode = useSetStepMode(jobId);
  const retry = useRetryStep(jobId);
  const stop = useStopStep(jobId);
  const rerunnable = step.status === "failed" || step.status === "done";

  return (
    <>
      <SegmentedControl
        value={step.mode}
        options={MODE_OPTIONS}
        disabled={setMode.isPending}
        onChange={(mode) => setMode.mutate({ step: step.key, mode })}
      />

      {step.status === "running" && (
        <Button
          variant="ghost"
          size="sm"
          disabled={stop.isPending}
          onClick={() => stop.mutate(step.key)}
        >
          зупинити
        </Button>
      )}

      {rerunnable && (
        <Button
          variant="quiet"
          size="sm"
          disabled={retry.isPending}
          onClick={() => retry.mutate(step.key)}
        >
          перезапустити
        </Button>
      )}
    </>
  );
}
