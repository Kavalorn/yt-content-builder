import type { JobSummary } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cx, fmt } from "@/shared/lib";
import { StepDot, STEP_TITLES, stepStatusLabel } from "@/entities/step";
import { jobStatusLabel } from "../model/status";
import { publishLine } from "../model/publish";

/**
 * Картка в списку задач.
 *
 * Раніше тут були назва, стан і вісім крапок — усе, що оркестратор знає про
 * СЕБЕ, і нічого про відео. Тому відрізнити задачу від задачі можна було лише
 * читанням назви, а на головне питання — «воно вже на каналі?» — список не
 * відповідав узагалі: доводилось відкривати кожну.
 *
 * Тепер картка показує саме відео: мініатюру, з якою воно вийде, довжину,
 * стан на YouTube і те, коли публікації чекати. Крапки лишились, але з ролі
 * єдиного змісту перейшли в роль підпису — де саме зараз конвеєр.
 *
 * Уся картка — одна ціль для кліку (посилання розтягнуте псевдоелементом), а
 * поверх неї лежить рівно одне справжнє посилання: на відео в YouTube. Тому це
 * `article` з кнопкою всередині, а не кнопка: посилання в кнопці не вкладають.
 */
export function JobCard({
  job,
  active,
  onSelect,
}: {
  job: JobSummary;
  active: boolean;
  onSelect: () => void;
}) {
  const line = publishLine(job);

  // Що з конвеєром просто зараз: працює важливіше за те, що чекає людину, а
  // обидва — важливіші за мовчазне «у черзі».
  const busy =
    job.steps.find((s) => s.status === "running") ??
    job.steps.find((s) => s.status === "waiting" || s.status === "awaiting_input") ??
    job.steps.find((s) => s.status === "failed");

  const seconds = job.durationSec ?? job.target_sec;

  return (
    <article className={cx("job-card", `s-${job.status}`, active && "active")}>
      <div className="job-shot">
        {job.thumb ? (
          <img src={`${fileUrl(job.thumb)}&v=${job.thumbAt}`} alt="" loading="lazy" />
        ) : (
          <span className="job-shot-none">мініатюри ще немає</span>
        )}

        {busy && (
          <span className={cx("job-stage", `st-${busy.status}`)}>
            <StepDot status={busy.status} />
            {STEP_TITLES[busy.key]}
            <i>{stepStatusLabel(busy.status)}</i>
          </span>
        )}

        <span className="job-len" title={job.durationSec ? "фактична довжина" : "ціль"}>
          {job.durationSec ? fmt.clock(seconds) : `~${fmt.clock(seconds)}`}
        </span>

        {job.publish.url && (
          <a
            className="job-yt"
            href={job.publish.url}
            target="_blank"
            rel="noreferrer"
            title="відкрити на YouTube"
          >
            YouTube ↗
          </a>
        )}
      </div>

      <div className="job-body">
        <button type="button" className="job-open" onClick={onSelect}>
          {job.title}
        </button>

        <span className={cx("job-pub", `t-${line.tone}`)}>
          <b>{line.label}</b>
          {line.hint && <i className={cx(line.flaw && "flaw")}>{line.hint}</i>}
        </span>

        <span className="job-meta">
          {[
            jobStatusLabel(job.status),
            fmt.day(job.created_at),
            job.cost_usd > 0 ? fmt.money(job.cost_usd) : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>

        <span className="job-card-pipeline">
          {job.steps.map((step) => (
            <StepDot
              key={step.key}
              status={step.status}
              title={`${STEP_TITLES[step.key]} — ${stepStatusLabel(step.status)}`}
            />
          ))}
        </span>
      </div>
    </article>
  );
}
