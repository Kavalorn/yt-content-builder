import type { Estimate, Job, Step, StepStat } from "@/shared/api";
import { cx, fmt, useNow } from "@/shared/lib";
import { Alert } from "@/shared/ui";
import { StepDot, STEP_TITLES, stepStatusLabel } from "@/entities/step";
import { StepControls } from "@/features/control-step";
import { StepReview } from "@/features/review-step";

/**
 * Кроки задачі з часом.
 *
 * Годинник тікає, поки щось працює, і зупиняється, щойно все стало: інтервал
 * живе рівно стільки, скільки є що рахувати. Досі час рахувався один раз при
 * малюванні, тому крок, який ішов годину, показував ту саму цифру, з якою
 * сторінку відкрили.
 *
 * Показуємо три різні речі, і плутати їх не можна: працює — скільки вже йде і
 * скільки зазвичай виходило; зроблено — скільки працював насправді; попереду —
 * прогноз. Прогноз береться з медіани минулих прогонів, перерахованої на
 * довжину саме цього відео.
 */
export function JobPipeline({
  job,
  steps,
  estimate,
}: {
  job: Job;
  steps: Step[];
  estimate?: Estimate;
}) {
  const running = steps.some((s) => s.status === "running");
  const now = useNow(running);
  const stats = new Map((estimate?.steps ?? []).map((s) => [s.key, s]));

  return (
    <div className="pipeline">
      {steps.map((step) => (
        <section className={cx("step", `st-${step.status}`)} key={step.key}>
          <header className="step-head">
            <StepDot status={step.status} />
            <span className="step-title">{STEP_TITLES[step.key]}</span>

            <StepTime step={step} now={now} stat={stats.get(step.key)} />

            <span className="note">
              {[step.cost_usd > 0 ? fmt.money(step.cost_usd) : null, stepStatusLabel(step.status)]
                .filter(Boolean)
                .join(" · ")}
            </span>

            <StepControls jobId={job.id} step={step} />
          </header>

          {step.error && <Alert>{step.error}</Alert>}

          <StepReview job={job} step={step} estimateSec={stats.get(step.key)?.estimateSec} />
        </section>
      ))}
    </div>
  );
}

/**
 * Час одного кроку.
 *
 * `worked_ms` — це робота, а не час на екрані. Крок із підтвердженням стоїть у
 * `waiting`, поки людина не натисне «продовжити», і різниця буває нічною:
 * мініатюра показувала «959 хв», хоч працювала чотири.
 */
function StepTime({ step, now, stat }: { step: Step; now: number; stat?: StepStat }) {
  const expected = stat?.estimateSec ?? null;

  if (step.status === "running" && step.started_at) {
    const ran = step.worked_ms + (now - step.started_at);
    const over = expected !== null && ran > expected * 1000 * 1.5;

    return (
      <span className={cx("step-time", "on", over && "over")}>
        {fmt.stopwatch(ran)}
        {expected !== null && <i> / ~{fmt.span(expected)}</i>}
      </span>
    );
  }

  if (step.worked_ms > 0) {
    return <span className="step-time">{fmt.stopwatch(step.worked_ms)}</span>;
  }

  if (expected !== null && step.status === "pending") {
    return <span className="step-time ahead">~{fmt.span(expected)}</span>;
  }

  return null;
}
