import path from "node:path";
import { Injectable } from "@nestjs/common";
import { exists, readText, writeFile } from "../../../../platform/files";
import { VideoNaming } from "../../domain/naming";
import { ScriptBlocks } from "../../domain/script-blocks";
import { ScriptFiles } from "../../domain/script-files";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { JournalService } from "../journal/journal.service";
import { JobQueue } from "../queue/job-queue.service";
import { ScriptEditError } from "./script-edit.service";

/**
 * Опис сцен, вставлений людиною в картці кроку «Сценарій сцен». Лягає в той
 * самий `scene-notes.md`, з якого крок «Сцени» будує картинку, і позначається
 * як ручний: крок його лишає, модель не кличеться.
 *
 * Крок, що чекав тексту чи впав, після цього йде далі сам. Той, що чекає «далі»
 * чи вже пройдений, лишається, як був: сцени, зібрані за старим описом, не
 * перебудовуються самі.
 */
@Injectable()
export class SceneNotesService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly queue: JobQueue,
    private readonly journal: JournalService,
    private readonly apps: VideoAppDirectory,
  ) {}

  async save(jobId: string, raw: unknown): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) throw new ScriptEditError("немає такої задачі", 404);
    const step = this.steps.get(jobId, "storyboard");
    if (!step) throw new ScriptEditError("у задачі немає кроку «Сценарій сцен»", 404);
    if (step.status === "running") throw new ScriptEditError("крок саме пише опис — дочекайтесь його", 409);
    const state = this.jobs.state(jobId);
    const { videoNo, scriptPath } = state;
    if (videoNo === undefined || !scriptPath || !(await exists(scriptPath))) {
      throw new ScriptEditError("сценарію ще немає — опис сцен пишеться до готового тексту", 409);
    }
    const text = SceneNotesService.text(raw);

    const file = path.join(VideoNaming.assetsDir(this.apps.ofJob(job), videoNo), ScriptFiles.SCENE_NOTES);
    await writeFile(file, `${text}\n`);
    this.jobs.patchState(jobId, { sceneNotesManual: true, sceneNotesOwn: undefined });

    const sections = ScriptFiles.sections(text);
    const blocks = ScriptBlocks.of(await readText(scriptPath)).length;
    this.steps.setArtifacts(jobId, "storyboard", { sceneNotesPath: file, sections, blocks, by: "manual", editedAt: Date.now() });
    this.journal.log(jobId, "storyboard", `опис сцен вставлено вручну: ${text.length} знаків, ${sections} розділ(ів) → ${file}`);
    if (sections > 0 && sections !== blocks) {
      this.journal.log(
        jobId,
        "storyboard",
        `розділів в описі сцен ${sections}, а блоків ${blocks} — сцени зіставлять їх за початком блоку`,
        "warn",
      );
    }

    if (step.status === "awaiting_input" || step.status === "failed") {
      this.steps.setInteracted(jobId, "storyboard");
      this.steps.setStatus(jobId, "storyboard", "pending");
      this.queue.enqueue(jobId);
    }
    this.journal.stateChanged(jobId);
  }

  private static text(raw: unknown): string {
    if (typeof raw !== "string") throw new ScriptEditError("опис сцен має бути рядком", 400);
    const text = raw.replace(/\r\n?/g, "\n").trim();
    if (!text) throw new ScriptEditError("порожній опис сцен", 400);
    if (text.length > ScriptFiles.NOTES_MAX) {
      throw new ScriptEditError(`задовгий опис сцен: ${text.length} знаків, межа — ${ScriptFiles.NOTES_MAX}`, 400);
    }
    return text;
  }
}
