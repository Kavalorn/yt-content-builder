import { http } from "@/shared/api";
import type {
  Health,
  JobDetail,
  JobSummary,
  MusicMode,
  PurgePlan,
  PurgeResult,
  StepKey,
  StepMode,
} from "@/shared/api";

export type CreateJobInput = {
  title: string;
  description: string;
  targetSec: number;
  voice: string;
  musicMode: MusicMode;
  modes: Record<StepKey, StepMode>;
  profiles?: Record<string, { model: string; effort: string }>;
};

export type ApproveInput = {
  step: StepKey;
  musicTrack?: string;
  musicMode?: MusicMode;
  musicDurationSec?: number;
};

/** Правка мініатюри: дешеві дії — на місці, дорогі — через чергу. */
export type ThumbInput = {
  title?: string;
  subtitle?: string | null;
  badge?: string | null;
  pick?: number;
  notes?: string;
  action?: "save" | "recompose" | "redraw" | "suggest";
};

export const jobApi = {
  health: () => http.get<Health>("/api/health"),
  list: () => http.get<JobSummary[]>("/api/jobs"),
  detail: (id: string) => http.get<JobDetail>(`/api/jobs/${id}`),
  create: (input: CreateJobInput) => http.post<JobDetail>("/api/jobs", input),
  approve: (id: string, input: ApproveInput) =>
    http.post<JobDetail>(`/api/jobs/${id}/approve`, input),
  thumb: (id: string, input: ThumbInput) =>
    http.post<JobDetail>(`/api/jobs/${id}/thumb`, input),
  uploadThumb: (id: string, file: File) =>
    http.upload<JobDetail>(`/api/jobs/${id}/thumb/upload`, file),
  retry: (id: string, step: StepKey) => http.post<JobDetail>(`/api/jobs/${id}/retry`, { step }),
  cancel: (id: string) => http.post<JobDetail>(`/api/jobs/${id}/cancel`),
  purgePlan: (id: string) => http.get<PurgePlan>(`/api/jobs/${id}/purge`),
  remove: (id: string, purge: boolean) =>
    http.del<{ ok: true; purge: PurgeResult | null }>(
      `/api/jobs/${id}${purge ? "?purge=1" : ""}`,
    ),
  setStepMode: (id: string, step: StepKey, mode: StepMode) =>
    http.patch<JobDetail>(`/api/jobs/${id}/steps/${step}`, { mode }),
};
