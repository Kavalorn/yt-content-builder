import type { ReactNode } from "react";
import type { Step } from "@/shared/api";
import { Button, ErrorNote, Note } from "@/shared/ui";
import { useApproveStep } from "@/entities/job";

/**
 * Кнопка «далі» для кроку, що став на паузу.
 *
 * Показується тільки в стані `waiting`: у `done` крок уже пропустили, і
 * підтверджувати нема чого.
 */
export function ContinueBar({
  jobId,
  step,
  note,
  label = "Продовжити",
  children,
}: {
  jobId: string;
  step: Step;
  note?: ReactNode;
  label?: string;
  children?: ReactNode;
}) {
  const approve = useApproveStep(jobId);
  if (step.status !== "waiting") return null;

  return (
    <div className="continue">
      {note && <Note>{note}</Note>}
      <div className="row">
        <Button
          disabled={approve.isPending}
          onClick={() => approve.mutate({ step: step.key })}
        >
          {label}
        </Button>
        {children}
      </div>
      <ErrorNote error={approve.error} />
    </div>
  );
}
