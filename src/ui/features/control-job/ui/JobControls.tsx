import type { Job } from "@/shared/api";
import { Button } from "@/shared/ui";
import { isLive, useCancelJob } from "@/entities/job";
import { DeleteJobButton } from "@/features/delete-job";

/** Зупинити прогін і прибрати задачу. */
export function JobControls({ job }: { job: Job }) {
  const cancel = useCancelJob(job.id);

  return (
    <div className="row">
      {isLive(job.status) && (
        <Button
          variant="ghost"
          size="sm"
          disabled={cancel.isPending}
          onClick={() => cancel.mutate()}
        >
          зупинити
        </Button>
      )}

      <DeleteJobButton job={job} />
    </div>
  );
}
