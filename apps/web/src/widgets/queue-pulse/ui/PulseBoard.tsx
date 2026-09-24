import Link from "next/link";
import type { Pulse, PulseJob } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, InfoTip, Note, Progress, Separator } from "@/shared/ui";
import { laneLabel } from "@/entities/job";
import { etaLabel, ranMs } from "@/entities/pulse";
import { STEP_SHORT, STEP_TITLES, StepDot, stepStatusLabel } from "@/entities/step";

/**
 * Уся черга розгорнуто — те, що відкривається натисканням на значок у шапці.
 *
 * Значок відповідає «чи зайнято», підказка — «чим і надовго», а це — «в якому
 * порядку і о котрій». Питання різні, і зводити їх в одне вікно немає сенсу:
 * перші два потрібні щохвилини, третє — коли планують вечір.
 *
 * Головне тут — час старту КОЖНОЇ задачі, а не лише її власна тривалість. Слот
 * один, тож четверте відео в черзі почнеться не тоді, коли його поставили, а
 * коли доробить решта; без цієї суми «сорок хвилин роботи» в четвертому рядку
 * читалось би як «за сорок хвилин буде готове».
 */
export function PulseBoard({
  pulse,
  now,
  onLeave,
}: {
  pulse: Pulse;
  now: number;
  onLeave: () => void;
}) {
  const { running, queue, blocked } = pulse;

  if (!running && queue.length === 0 && blocked.length === 0) {
    return <Note>черга порожня — машина вільна</Note>;
  }

  return (
    <div className="grid gap-5">
      {running && <Current job={running} now={now} onLeave={onLeave} />}

      {queue.length > 0 && (
        <section className="grid gap-2">
          <h3 className="text-muted-foreground text-xs font-medium">
            Далі в черзі · {queue.length}
          </h3>
          {queue.map((job) => (
            <Row key={job.id} job={job} now={now} onLeave={onLeave} />
          ))}
        </section>
      )}

      {blocked.length > 0 && (
        <section className="grid gap-2">
          <h3 className="text-warning text-xs font-medium">Чекають вас · {blocked.length}</h3>
          {blocked.map((job) => (
            <Row key={job.id} job={job} now={now} onLeave={onLeave} />
          ))}
        </section>
      )}

      {pulse.totalLeftSec !== null && (
        <>
          <Separator />
          <p className="text-muted-foreground flex flex-wrap items-center gap-x-1 text-xs">
            Разом ~{fmt.span(pulse.totalLeftSec)}
            {pulse.etaAt && <> · звільниться {etaLabel(pulse.etaAt, now)}</>}
            <InfoTip>Прогноз — медіана минулих прогонів, перерахована на довжину цього відео.</InfoTip>
          </p>
        </>
      )}
    </div>
  );
}

/** Те, що працює просто зараз: єдиний рядок із живим лічильником. */
function Current({ job, now, onLeave }: { job: PulseJob; now: number; onLeave: () => void }) {
  const step = job.step;
  const ran = ranMs(job, now);
  const expected = step?.expectedSec || null;
  const over = ran !== null && expected !== null && ran > expected * 1000 * 1.5;

  return (
    <section className="border-primary/30 bg-primary/5 grid gap-2 rounded-lg border p-3">
      <div className="flex items-center gap-2">
        <StepDot status={step?.status ?? "running"} />
        <span className="text-sm font-medium">{step ? STEP_TITLES[step.key] : "працює"}</span>
        <span
          className={cn(
            "ml-auto font-mono text-xs tabular-nums",
            over ? "text-warning" : "text-primary",
          )}
        >
          {ran !== null && fmt.stopwatch(ran)}
          {expected !== null && <i className="opacity-60"> / ~{fmt.span(expected)}</i>}
        </span>
      </div>

      {expected !== null && ran !== null && (
        <Progress
          className="h-1"
          value={Math.min(100, Math.round((ran / (expected * 1000)) * 100))}
        />
      )}

      <Title job={job} onLeave={onLeave} />

      <p className="text-muted-foreground text-xs">
        {job.leftSec !== null && <>лишилось ~{fmt.span(job.leftSec)}</>}
        {job.etaAt && <> · буде {etaLabel(job.etaAt, now)}</>}
        {step && step.runs > 0 && <> · медіана {step.runs} прогонів</>}
        {step && step.runs === 0 && <> · цей крок ще не міряли</>}
      </p>
    </section>
  );
}

/** Рядок черги або паузи: місце, назва й час, якого чекати. */
function Row({ job, now, onLeave }: { job: PulseJob; now: number; onLeave: () => void }) {
  const place = job.queue && job.queue.place > 0 ? job.queue : null;

  return (
    <div className="flex items-baseline gap-2.5 rounded-lg border px-3 py-2">
      {place ? (
        <Badge variant="secondary" className="shrink-0 self-center">
          {place.place}
        </Badge>
      ) : (
        <StepDot status={job.step?.status ?? "waiting"} className="shrink-0 self-center" />
      )}

      <div className="grid min-w-0 flex-1 gap-0.5">
        <Title job={job} onLeave={onLeave} />
        <span className="text-muted-foreground text-xs">
          {job.step === null && "—"}
          {job.step?.status === "pending" && `почне з: ${STEP_SHORT[job.step.key]}`}
          {job.step && job.step.status !== "pending" && (
            <>
              {STEP_SHORT[job.step.key]}
              {job.needsYou && ` — ${stepStatusLabel(job.step.status)}`}
            </>
          )}
          {place && <> · {laneLabel(place.lane)}</>}
        </span>
      </div>

      <span className="text-muted-foreground shrink-0 text-right text-xs tabular-nums">
        {job.startsInSec !== null && job.startsInSec > 0 && (
          <>почнеться ~через {fmt.span(job.startsInSec)}</>
        )}
        {job.leftSec !== null && (
          <>
            <br />~{fmt.span(job.leftSec)} роботи
          </>
        )}
      </span>
    </div>
  );
}

/**
 * Назва — посилання на задачу.
 *
 * Вікно за собою закриваємо самі: маршрутизатор змінить адресу, але Radix
 * лишить накладку, і людина опиниться на новій сторінці, накритій вікном
 * черги.
 */
const Title = ({ job, onLeave }: { job: PulseJob; onLeave: () => void }) => (
  <Link
    href={`/jobs/${job.id}`}
    onClick={onLeave}
    className="hover:text-primary truncate text-sm leading-snug font-medium"
  >
    {job.title}
  </Link>
);
