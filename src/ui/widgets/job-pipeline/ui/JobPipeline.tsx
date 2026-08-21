import type { Job, Step } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Alert } from "@/shared/ui";
import { StepDot, STEP_TITLES, stepStatusLabel } from "@/entities/step";
import { StepControls } from "@/features/control-step";
import { StepReview } from "@/features/review-step";

/** Скільки крок уже триває — для того, що йде, рахується від «зараз». */
function duration(step: Step): string | null {
  if (!step.started_at) return null;
  return fmt.elapsed((step.finished_at ?? Date.now()) - step.started_at);
}

export function JobPipeline({ job, steps }: { job: Job; steps: Step[] }) {
  return (
    <div className="pipeline">
      {steps.map((step) => (
        <section className="step" key={step.key}>
          <header className="step-head">
            <StepDot status={step.status} />
            <span className="step-title">{STEP_TITLES[step.key]}</span>
            <span className="note">
              {[
                duration(step),
                step.cost_usd > 0 ? fmt.money(step.cost_usd) : null,
                stepStatusLabel(step.status),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <StepControls jobId={job.id} step={step} />
          </header>

          {step.error && <Alert>{step.error}</Alert>}

          <StepReview job={job} step={step} />
        </section>
      ))}
    </div>
  );
}
