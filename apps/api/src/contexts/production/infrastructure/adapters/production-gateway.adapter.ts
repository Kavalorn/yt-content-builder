import { Injectable } from "@nestjs/common";
import { exists, readText } from "../../../../platform/files";
import { ProductionGateway, type Narration } from "../../../publishing/public-api";
import { JournalService } from "../../application/journal/journal.service";
import type { Job, JobState } from "../../domain/job";
import { ScriptSources, type Source } from "../../domain/parse/sources";
import { Timeline, type Act } from "../../domain/parse/timings";
import { ToonFormat } from "../../domain/parse/toon";
import { JobRepository } from "../persistence/job.repository";
import { JobStepRepository } from "../persistence/job-step.repository";
import { VideoAppDirectory } from "../video-apps/video-app.directory";

/** Задачі й матеріали виробництва — для картки, квоти й перемикача каналів публікації. */
@Injectable()
export class ProductionGatewayAdapter extends ProductionGateway {
  constructor(
    private readonly jobRepo: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly journal: JournalService,
    private readonly apps: VideoAppDirectory,
  ) {
    super();
  }

  jobs(): Job[] {
    return this.jobRepo.list();
  }

  state(jobId: string): JobState {
    return this.jobRepo.state(jobId);
  }

  jobsPerChannel(): Map<string | null, number> {
    return this.jobRepo.perChannel();
  }

  appProblem(rel: string): string | null {
    return this.apps.problem(rel);
  }

  appRoot(job: Job): string {
    return this.apps.ofJob(job).root;
  }

  /** Панель малює приватність з артефактів кроку, а не зі стану, — правимо обидва. */
  recordPrivacy(jobId: string, privacyStatus: string): void {
    this.jobRepo.patchState(jobId, { publishStatus: privacyStatus });
    const step = this.steps.get(jobId, "publish");
    if (step) {
      const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
      this.steps.setArtifacts(jobId, "publish", { ...artifacts, privacyStatus });
    }
    this.journal.stateChanged(jobId);
  }

  async acts(state: JobState): Promise<Act[]> {
    const csv = state.timelineCsv;
    if (!csv || !(await exists(csv))) return [];
    return Timeline.parseCsv(await readText(csv).catch(() => ""));
  }

  async narration(state: JobState): Promise<Narration> {
    const toon = state.toonPath;
    if (!toon || !(await exists(toon))) return [];
    return ToonFormat.parse(await readText(toon).catch(() => "")).sentences;
  }

  /** Хвіст `SOURCES_JSON` міг ще не розібратись — тоді з файлу сценарію чи ручного тексту. */
  async sources(job: Job, state: JobState): Promise<Source[]> {
    if (state.scriptSources?.length) return state.scriptSources;
    if (state.scriptPath) {
      const found = ScriptSources.split(await readText(state.scriptPath).catch(() => "")).sources;
      if (found.length) return found;
    }
    return job.script_mode === "manual" ? ScriptSources.split(job.script_text ?? "").sources : [];
  }
}
