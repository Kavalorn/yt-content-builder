import type { StepStatus } from "@/shared/api";
import { cx } from "@/shared/lib";

export const StepDot = ({ status, title }: { status: StepStatus; title?: string }) => (
  <span className={cx("dot", status)} title={title} />
);
