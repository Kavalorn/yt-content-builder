import { Injectable } from "@nestjs/common";
import type { VoiceChunk } from "@ycb/contracts";
import { STEP_TITLES } from "../../../../platform/config";
import { exists, readText } from "../../../../platform/files";
import type { JobStep } from "../../domain/job";
import { Timeline } from "../../domain/parse/timings";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { JobRequestError } from "../jobs/job-request.error";
import { JournalService } from "../journal/journal.service";
import { VoiceStep } from "../pipeline/steps/voice.step";
import { JobQueue } from "../queue/job-queue.service";

/** Те, що крок озвучки кладе в артефакти про кожен чанк. */
type ChunkReport = { id: number; similarity?: number | null; problems?: string[] };

/**
 * Озвучка на паузі: які в ній чанки — і новий дубль одного з них.
 *
 * Дубль — не правка на місці, а прогін кроку: сервіс озвучки тримає відеокарту,
 * і йти до нього повз чергу означало б зіткнутися з чужою задачею.
 */
@Injectable()
export class VoiceActionsService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly queue: JobQueue,
    private readonly journal: JournalService,
  ) {}

  /** Межі й текст — із `timeline.csv` склейки, оцінки QC — з артефактів кроку. */
  async chunks(jobId: string): Promise<VoiceChunk[]> {
    if (!this.jobs.get(jobId)) throw new JobRequestError("немає такої задачі", 404);
    const step = this.steps.get(jobId, "voice");
    if (!step) throw new JobRequestError("у задачі немає кроку озвучки", 404);

    const { timelineCsv, videoNo } = this.jobs.state(jobId);
    if (!timelineCsv || videoNo === undefined || !(await exists(timelineCsv))) return [];

    const reports = new Map(VoiceActionsService.reports(step).map((r) => [r.id, r]));
    return Timeline.parseCsv(await readText(timelineCsv)).map((act) => {
      const report = reports.get(act.id);
      return {
        id: act.id,
        start: act.start,
        end: act.end,
        text: act.text,
        wav: VoiceStep.chunkWav(videoNo, act.id),
        similarity: report?.similarity ?? null,
        problems: report?.problems ?? [],
      };
    });
  }

  /**
   * Лише поки озвучка чекає «далі»: після неї по таймінгах уже пішли музика й
   * сцени, і новий дубль розійшовся б із ними. Після дубля крок знову спиняється
   * на прослуховуванні — навіть якщо його встигли перемкнути на «авто».
   */
  regen(jobId: string, raw: unknown): void {
    if (!this.jobs.get(jobId)) throw new JobRequestError("немає такої задачі", 404);
    const step = this.steps.get(jobId, "voice");
    if (!step) throw new JobRequestError("у задачі немає кроку озвучки", 404);
    if (this.queue.inFlight(jobId)) throw new JobRequestError("задача вже в черзі — дочекайтесь її", 409);
    if (step.status !== "waiting") {
      throw new JobRequestError(`чанк переозвучується, поки озвучка чекає на «далі», а зараз крок у стані «${step.status}»`, 409);
    }

    const id = Number(raw);
    if (!Number.isInteger(id)) throw new JobRequestError("номер чанка має бути цілим числом");
    if (!VoiceActionsService.reports(step).some((r) => r.id === id)) throw new JobRequestError(`немає чанка #${id}`, 404);

    this.jobs.patchState(jobId, { voiceRegen: [id] });
    this.steps.setMode(jobId, "voice", "confirm");
    this.steps.setStatus(jobId, "voice", "pending");
    this.journal.log(jobId, "voice", `${STEP_TITLES.voice}: новий дубль чанка #${id} — у черзі`);
    this.queue.enqueue(jobId);
    this.journal.stateChanged(jobId);
  }

  private static reports(step: JobStep): ChunkReport[] {
    try {
      const artifacts = JSON.parse(step.artifacts_json ?? "{}") as { chunks?: ChunkReport[] };
      return Array.isArray(artifacts.chunks) ? artifacts.chunks : [];
    } catch {
      return [];
    }
  }
}
