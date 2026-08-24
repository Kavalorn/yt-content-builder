import { AlertCircleIcon } from "lucide-react";
import { Alert, AlertDescription, Card, CardContent, ErrorNote, Note } from "@/shared/ui";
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
 * картка, витрати, живий виклик і журнал. Опитування лишилось одне: галочка
 * реплік живе в наскрізних налаштуваннях, а про них потік подій нічого не
 * знає — журнал бере їх тим самим запитом, що й сторінка налаштувань.
 */
export function JobBoard({ jobId }: { jobId: string }) {
  useJobStream(jobId);

  const { data, error } = useJob(jobId);
  const { data: live } = useLiveCall(jobId);

  if (error) {
    return (
      <Card>
        <CardContent>
          <ErrorNote error={error} />
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent>
          <Note>завантажую…</Note>
        </CardContent>
      </Card>
    );
  }

  const { job, steps, estimate, queue } = data;

  return (
    <Card>
      <CardContent className="grid gap-5">
        <JobHeader job={job} estimate={estimate} queue={queue} />

        {job.error && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertDescription>{job.error}</AlertDescription>
          </Alert>
        )}

        <LiveIndicator live={live ?? null} />
        <TokenReport job={job} />
        <ModelTuner jobId={job.id} />

        <JobPipeline job={job} steps={steps} estimate={estimate} />
        <JobLog jobId={job.id} />
      </CardContent>
    </Card>
  );
}
