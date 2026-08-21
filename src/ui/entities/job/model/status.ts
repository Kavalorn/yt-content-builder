import type { JobStatus } from "@/shared/api";

const LABELS: Record<JobStatus, string> = {
  pending: "у черзі",
  running: "працює",
  waiting: "чекає на вас",
  done: "готово",
  failed: "помилка",
  cancelled: "скасовано",
};

export const jobStatusLabel = (status: JobStatus) => LABELS[status] ?? status;

/** Задачу ще можна зупинити. */
export const isLive = (status: JobStatus) => status === "running" || status === "pending";
