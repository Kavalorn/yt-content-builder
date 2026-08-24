import type { Job } from "@/shared/api";
import { Button } from "@/shared/ui";
import { isLive, useCancelJob } from "@/entities/job";
import { DeleteJobButton } from "@/features/delete-job";

/** Зупинити прогін і прибрати задачу. */
export function JobControls({ job }: { job: Job }) {
  const cancel = useCancelJob(job.id);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isLive(job.status) && (
        <Button
          variant="outline"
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
