import type { ReactNode } from "react";
import type { Step } from "@/shared/api";
import { ActionPanel, Button, ErrorNote, InfoTip, Note } from "@/shared/ui";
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
  info,
  label = "Продовжити",
  blocked,
  children,
}: {
  jobId: string;
  step: Step;
  /** Стан, який треба бачити перед «далі», — рядком над кнопкою. */
  note?: ReactNode;
  /** Пояснення — за ⓘ біля кнопки. */
  info?: ReactNode;
  label?: string;
  /** Чому «далі» зараз не можна — наприклад, правка ще не збережена. */
  blocked?: string;
  children?: ReactNode;
}) {
  const approve = useApproveStep(jobId);
  if (step.status !== "waiting") return null;

  return (
    <ActionPanel>
      {note && <Note>{note}</Note>}
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1">
          <Button
            disabled={approve.isPending || Boolean(blocked)}
            title={blocked}
            onClick={() => approve.mutate({ step: step.key })}
          >
            {label}
          </Button>
          {info && <InfoTip>{info}</InfoTip>}
        </span>
        {children}
      </div>
      <ErrorNote error={approve.error} />
    </ActionPanel>
  );
}
