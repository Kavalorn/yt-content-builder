import { Injectable } from "@nestjs/common";
import { exists, readText } from "../../../../platform/files";
import { ProductionGateway, type Narration } from "../../../publishing/public-api";
import { publishStateChange } from "../../application/journal";
import { appOfJob, appProblem } from "../../application/video-apps";
import { splitSources, type Source } from "../../domain/parse/sources";
import { parseTimelineCsv, type Act } from "../../domain/parse/timings";
import { parseToon } from "../../domain/parse/toon";
import {
  getState,
  getStep,
  jobsPerChannel,
  listJobs,
  patchState,
  setStepArtifacts,
  type Job,
  type JobState,
} from "../persistence/jobs.repository";

/** Задачі й матеріали виробництва — для картки, квоти й перемикача каналів публікації. */
@Injectable()
export class ProductionGatewayAdapter extends ProductionGateway {
  jobs(): Job[] {
    return listJobs();
  }

  state(jobId: string): JobState {
    return getState(jobId);
  }

  jobsPerChannel(): Map<string | null, number> {
    return jobsPerChannel();
  }

  appProblem(rel: string): string | null {
    return appProblem(rel);
  }

  appRoot(job: Job): string {
    return appOfJob(job).root;
  }

  /** Панель малює приватність з артефактів кроку, а не зі стану, — правимо обидва. */
  recordPrivacy(jobId: string, privacyStatus: string): void {
    patchState(jobId, { publishStatus: privacyStatus });
    const step = getStep(jobId, "publish");
    if (step) {
      const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
      setStepArtifacts(jobId, "publish", { ...artifacts, privacyStatus });
    }
    publishStateChange(jobId);
  }

  async acts(state: JobState): Promise<Act[]> {
    const csv = state.timelineCsv;
    if (!csv || !(await exists(csv))) return [];
    return parseTimelineCsv(await readText(csv).catch(() => ""));
  }

  async narration(state: JobState): Promise<Narration> {
    const toon = state.toonPath;
    if (!toon || !(await exists(toon))) return [];
    return parseToon(await readText(toon).catch(() => "")).sentences;
  }

  /**
   * Джерела — зі стану; коли там порожньо — з файлу сценарію чи збереженого
   * ручного тексту: хвіст `SOURCES_JSON` міг ще не розібратись.
   */
  async sources(job: Job, state: JobState): Promise<Source[]> {
    if (state.scriptSources?.length) return state.scriptSources;
    if (state.scriptPath) {
      const found = splitSources(await readText(state.scriptPath).catch(() => "")).sources;
      if (found.length) return found;
    }
    return job.script_mode === "manual" ? splitSources(job.script_text ?? "").sources : [];
  }
}
