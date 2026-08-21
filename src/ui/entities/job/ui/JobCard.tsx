import type { JobSummary } from "@/shared/api";
import { cx, fmt } from "@/shared/lib";
import { StepDot } from "@/entities/step";
import { jobStatusLabel } from "../model/status";

/** Рядок у списку задач: назва, стан, ціна і шість крапок пайплайну. */
export function JobCard({
  job,
  active,
  onSelect,
}: {
  job: JobSummary;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button type="button" className={cx("job-card", active && "active")} onClick={onSelect}>
      <span className="job-card-title">{job.title}</span>
      <span className="note">
        {jobStatusLabel(job.status)} · {fmt.minutes(job.target_sec)}
        {job.cost_usd > 0 && ` · ${fmt.money(job.cost_usd)}`}
      </span>
      <span className="job-card-pipeline">
        {job.steps.map((step) => (
          <StepDot key={step.key} status={step.status} title={step.key} />
        ))}
      </span>
    </button>
  );
}
