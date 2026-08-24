import type { StepStatus } from "@/shared/api";
import { cn } from "@/shared/lib";

/** Колір крапки — це і є стан кроку; іншого підпису в списку задач немає. */
export const STEP_TONE: Record<StepStatus, string> = {
  pending: "bg-muted-foreground/40",
  running: "bg-primary shadow-[0_0_8px_var(--primary)]",
  waiting: "bg-warning",
  awaiting_input: "bg-warning",
  done: "bg-success",
  failed: "bg-destructive",
  skipped: "bg-muted-foreground/25",
};

export const StepDot = ({
  status,
  title,
  className,
}: {
  status: StepStatus;
  title?: string;
  className?: string;
}) => (
  <span
    title={title}
    className={cn("inline-block size-2.5 shrink-0 rounded-full", STEP_TONE[status], className)}
  />
);
