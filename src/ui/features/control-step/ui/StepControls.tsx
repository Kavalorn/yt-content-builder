import type { Step, StepMode } from "@/shared/api";
import { Button, SegmentedControl } from "@/shared/ui";
import { useRetryStep, useSetStepMode } from "@/entities/job";

const MODE_OPTIONS: { value: StepMode; label: string }[] = [
  { value: "auto", label: "авто" },
  { value: "confirm", label: "підтвердити" },
];

/**
 * Керування одним кроком: пауза перед наступним і перезапуск.
 *
 * Перезапуск доступний і для готового кроку — саме так переписують сценарій,
 * який не сподобався.
 */
export function StepControls({ jobId, step }: { jobId: string; step: Step }) {
  const setMode = useSetStepMode(jobId);
  const retry = useRetryStep(jobId);
  const rerunnable = step.status === "failed" || step.status === "done";

  return (
    <>
      <SegmentedControl
        value={step.mode}
        options={MODE_OPTIONS}
        disabled={setMode.isPending}
        onChange={(mode) => setMode.mutate({ step: step.key, mode })}
      />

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
