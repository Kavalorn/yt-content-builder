import { ThumbTemplateText, useFileText, type Job, type JobSummary, type ThumbValues } from "@/shared/api";
import { useJob, useJobs } from "@/entities/job";

/**
 * Значення змінних шаблону з обраної задачі — для прев'ю й пробного прогону в
 * пісочниці. Складає їх та сама функція словника, що й крок на сервері, тож
 * тут модель бачить рівно те, що побачить на кроці 7.
 */
export function useJobValues(jobId: string | null): {
  jobs: JobSummary[];
  job: Job | null;
  values: ThumbValues | null;
  loading: boolean;
} {
  const { data: jobs = [] } = useJobs();
  const detail = useJob(jobId);
  const job = jobId ? (detail.data?.job ?? null) : null;
  const script = useFileText(job?.state.scriptPath);

  if (!job) return { jobs, job: null, values: null, loading: Boolean(jobId) && detail.isLoading };
  const values = ThumbTemplateText.values({
    title: job.title,
    description: job.description,
    script: script.data ?? null,
  });
  return { jobs, job, values, loading: script.isLoading };
}
