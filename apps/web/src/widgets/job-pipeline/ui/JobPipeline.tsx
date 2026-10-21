import { AlertCircleIcon } from "lucide-react";
import { claudeSignedOut, type Estimate, type Job, type Step, type StepStat } from "@/shared/api";
import { cn, fmt, useNow } from "@/shared/lib";
import { Alert, AlertDescription, ErrorNote } from "@/shared/ui";
import { useResumeJob } from "@/entities/job";
import { EARLY_HINT, isOpenEarly, StepDot, STEP_TITLES, stepStatusLabel } from "@/entities/step";
import { ClaudeLogin } from "@/features/claude-login";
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
    <div className="grid gap-2">
      {steps.map((step) => {
        /*
         * Приглушений рядок читається як «сюди зараз не можна», і для кроку в
         * черзі це правда — крім мініатюри й публікації. Їхні панелі відкриті
         * ще до того, як прогін дійде до кроку, тож гасити рядок із робочим
         * полем усередині означало б ховати єдину дію, яку тут можна зробити.
         */
        const early = isOpenEarly(job, step);

        return (
          <section
            key={step.key}
            className={cn(
              "bg-white/2 grid gap-3 rounded-lg border p-3.5 transition-colors",
              step.status === "running" && "border-success bg-primary/5",
              (step.status === "waiting" || step.status === "awaiting_input") &&
                "border-warning/40 bg-warning/5",
              step.status === "failed" && "border-destructive/40 bg-destructive/5",
              step.status === "pending" && !early && "opacity-70",
            )}
          >
            <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <StepDot status={step.status} />
              <span className="text-sm font-medium">{STEP_TITLES[step.key]}</span>

              <StepTime step={step} now={now} stat={stats.get(step.key)} />

              <span className="text-muted-foreground text-xs">
                {[
                  step.cost_usd > 0 ? fmt.money(step.cost_usd) : null,
                  early ? EARLY_HINT[step.key] : stepStatusLabel(step.status),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>

              <span className="ml-auto flex flex-wrap items-center gap-2">
                <StepControls job={job} step={step} />
              </span>
            </header>

            {step.error && (
              <Alert variant="destructive">
                <AlertCircleIcon />
                <AlertDescription>
                  {fmt.plain(step.error)}
                  {claudeSignedOut(step.error) && <SignInAndResume job={job} />}
                </AlertDescription>
              </Alert>
            )}

            <StepReview job={job} step={step} estimateSec={stats.get(step.key)?.estimateSec} />
          </section>
        );
      })}
    </div>
  );
}

/**
 * Крок упав, бо Claude Code вийшов з акаунта. Входять заради того, щоб
 * задача пішла далі, тож після входу вона сама стає в чергу з того ж місця.
 */
function SignInAndResume({ job }: { job: Job }) {
  const resume = useResumeJob(job.id);
  const stopped = job.status === "failed" || job.status === "cancelled";

  return (
    <div className="mt-1 grid gap-1">
      <ClaudeLogin
        label={stopped ? "увійти в Claude і продовжити" : "увійти в Claude"}
        onDone={stopped ? () => resume.mutate() : undefined}
      />
      <ErrorNote error={resume.error} />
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
  const base = "font-mono text-xs tabular-nums";

  if (step.status === "running" && step.started_at) {
    const ran = step.worked_ms + (now - step.started_at);
    const over = expected !== null && ran > expected * 1000 * 1.5;

    return (
      <span className={cn(base, over ? "text-warning" : "text-primary")}>
        {fmt.stopwatch(ran)}
        {expected !== null && <i className="opacity-60"> / ~{fmt.span(expected)}</i>}
      </span>
    );
  }

  if (step.worked_ms > 0) {
    return <span className={cn(base, "text-muted-foreground")}>{fmt.stopwatch(step.worked_ms)}</span>;
  }

  if (expected !== null && step.status === "pending") {
    return <span className={cn(base, "text-muted-foreground/70")}>~{fmt.span(expected)}</span>;
  }

  return null;
}
