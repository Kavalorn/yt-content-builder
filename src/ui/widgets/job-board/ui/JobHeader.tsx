import type { Job } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Stat, Stats } from "@/shared/ui";
import { JobControls } from "@/features/control-job";

export function JobHeader({ job }: { job: Job }) {
  return (
    <div className="row spread top">
      <div>
        <h2>{job.title}</h2>
        <Stats>
          <Stat label="ціль">{fmt.minutes(job.target_sec)}</Stat>
          {job.state.voiceSec && <Stat label="озвучка">{fmt.clock(job.state.voiceSec)}</Stat>}
          {job.composition_id && <Stat label="композиція">{job.composition_id}</Stat>}
          <Stat label="витрачено">{fmt.money(job.cost_usd)}</Stat>
        </Stats>
      </div>
      <JobControls job={job} />
    </div>
  );
}
