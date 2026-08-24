import { Link } from "@tanstack/react-router";
import type { JobSummary } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cx, fmt } from "@/shared/lib";
import { StepDot, STEP_TITLES, stepStatusLabel } from "@/entities/step";
import { jobStatusLabel, laneLabel } from "../model/status";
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
 * `article` з посиланням усередині, а не саме посилання: посилання в посилання
 * не вкладають.
 *
 * Назва веде на адресу задачі, а не смикає обробник: `/jobs/<id>` можна
 * відкрити в сусідній вкладці середньою кнопкою — а саме так і дивляться два
 * прогони поруч.
 */
export function JobCard({ job }: { job: JobSummary }) {
  const line = publishLine(job);

  // Що з конвеєром просто зараз: працює важливіше за те, що чекає людину, а
  // обидва — важливіші за мовчазне «у черзі».
  const busy =
    job.steps.find((s) => s.status === "running") ??
    job.steps.find((s) => s.status === "waiting" || s.status === "awaiting_input") ??
    job.steps.find((s) => s.status === "failed");

  /*
   * Місце в черзі витісняє мітку кроку, а не додається до неї.
   *
   * Поки задача стоїть, крок під нею не робиться, і показувати «Рендер —
   * очікує» на відео, перед яким ще двоє, означає обіцяти роботу, якої зараз
   * немає. Номер відповідає на справжнє питання — скільки чекати.
   */
  const place = job.queue && job.queue.place > 0 ? job.queue : null;

  const seconds = job.durationSec ?? job.target_sec;

  return (
    <article className={cx("job-card", `s-${job.status}`)}>
      <div className="job-shot">
        {job.thumb ? (
          <img src={`${fileUrl(job.thumb)}&v=${job.thumbAt}`} alt="" loading="lazy" />
        ) : (
          <span className="job-shot-none">мініатюри ще немає</span>
        )}

        {place ? (
          <span className="job-stage st-queued">
            <b className="job-place">{place.place}</b>
            {laneLabel(place.lane)}
          </span>
        ) : (
          busy && (
            <span className={cx("job-stage", `st-${busy.status}`)}>
              <StepDot status={busy.status} />
              {STEP_TITLES[busy.key]}
              <i>{stepStatusLabel(busy.status)}</i>
            </span>
          )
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
        <Link className="job-open" to="/jobs/$jobId" params={{ jobId: job.id }}>
          {job.title}
        </Link>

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
