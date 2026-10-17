import type { Estimate, Job, QueueSlot } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Stat, Stats } from "@/shared/ui";
import { queueLabel } from "@/entities/job";
import { JobControls } from "@/features/control-job";

export function JobHeader({
  job,
  estimate,
  queue,
}: {
  job: Job;
  estimate?: Estimate;
  queue?: QueueSlot | null;
}) {
  // Прогноз лишається доречним, лише поки прогін іде: на завершеній задачі це
  // вже не «скільки чекати», а «скільки чекали», і на це є час кроків.
  const left = job.status === "running" || job.status === "pending" ? estimate?.leftSec : null;

  /*
   * Скільки задач попереду — окремо від «лишилось».
   *
   * Прогноз рахує тільки роботу САМОЇ задачі, тож на четвертому відео в черзі
   * він показував би сорок хвилин, а чекати довелось би півдня. Номер у смузі
   * — єдине, що про це каже.
   */
  const place = queueLabel(queue);

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="grid gap-2">
        <h2 className="text-lg leading-tight font-semibold">{job.title}</h2>
        <Stats>
          <Stat label="ціль">{fmt.minutes(job.target_sec)}</Stat>
          {job.state.voiceSec && <Stat label="озвучка">{fmt.clock(job.state.voiceSec)}</Stat>}
          {job.composition_id && <Stat label="композиція">{job.composition_id}</Stat>}
          <Stat label="витрачено">{fmt.money(job.cost_usd)}</Stat>
          {left ? <Stat label="лишилось">~{fmt.span(left)}</Stat> : null}
          {place ? <Stat label="черга">{place}</Stat> : null}
          {job.status === "scheduled" && job.state.startAt ? (
            <Stat label="старт">{fmt.stamp(job.state.startAt)}</Stat>
          ) : null}
        </Stats>
      </div>
      <JobControls job={job} />
    </div>
  );
}
