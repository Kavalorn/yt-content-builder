import type { Estimate, Job } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Stat, Stats } from "@/shared/ui";
import { JobControls } from "@/features/control-job";

export function JobHeader({ job, estimate }: { job: Job; estimate?: Estimate }) {
  // Прогноз лишається доречним, лише поки прогін іде: на завершеній задачі це
  // вже не «скільки чекати», а «скільки чекали», і на це є час кроків.
  const left = job.status === "running" || job.status === "pending" ? estimate?.leftSec : null;

  return (
    <div className="row spread top">
      <div>
        <h2>{job.title}</h2>
        <Stats>
          <Stat label="ціль">{fmt.minutes(job.target_sec)}</Stat>
          {job.state.voiceSec && <Stat label="озвучка">{fmt.clock(job.state.voiceSec)}</Stat>}
          {job.composition_id && <Stat label="композиція">{job.composition_id}</Stat>}
          <Stat label="витрачено">{fmt.money(job.cost_usd)}</Stat>
          {left ? <Stat label="лишилось">~{fmt.span(left)}</Stat> : null}
        </Stats>
      </div>
      <JobControls job={job} />
    </div>
  );
}
