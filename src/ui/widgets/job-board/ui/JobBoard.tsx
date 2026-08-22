import { Alert, Card, ErrorNote, Note } from "@/shared/ui";
import { LiveIndicator, useLiveCall } from "@/entities/claude-call";
import { useJob } from "@/entities/job";
import { useJobStream } from "@/features/job-stream";
import { ModelTuner } from "@/features/tune-model";
import { JobLog } from "@/widgets/job-log";
import { JobPipeline } from "@/widgets/job-pipeline";
import { TokenReport } from "@/widgets/token-report";
import { JobHeader } from "./JobHeader";

/**
 * Уся права колонка однієї задачі.
 *
 * Тут єдина підписка на потік подій — і саме через неї оновлюється все інше:
 * картка, витрати, живий виклик і журнал. Опитування сервера в цій колонці
 * немає ніде.
 */
export function JobBoard({ jobId }: { jobId: string }) {
  useJobStream(jobId);

  const { data, error } = useJob(jobId);
  const { data: live } = useLiveCall(jobId);

  if (error) {
    return (
      <Card>
        <ErrorNote error={error} />
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <Note>завантажую…</Note>
      </Card>
    );
  }

  const { job, steps, estimate } = data;

  return (
    <Card>
      <JobHeader job={job} estimate={estimate} />

      {job.error && <Alert>{job.error}</Alert>}

      <LiveIndicator live={live ?? null} />
      <TokenReport job={job} />
      <ModelTuner jobId={job.id} />

      <JobPipeline job={job} steps={steps} estimate={estimate} />
      <JobLog jobId={job.id} />
    </Card>
  );
}
