import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { writeFile } from "../../../../platform/files";
import { IMAGE_EXTS, IMAGE_MAX_BYTES, type Upload } from "../../../../platform/upload";
import type { Job } from "../../domain/job";
import { JobNoteRepository } from "../../infrastructure/persistence/job-note.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { JournalService } from "../journal/journal.service";
import { JobRequestError } from "./job-request.error";

/** Більше — це вже галерея. */
export const NOTE_SHOTS_MAX = 6;
const NOTE_MAX = 4000;

/** Замітки до задачі — те, що написала людина, а не конвеєр; картинки — файлами поруч. */
@Injectable()
export class JobNotesService {
  constructor(
    private readonly notes: JobNoteRepository,
    private readonly apps: VideoAppDirectory,
    private readonly journal: JournalService,
  ) {}

  async add(job: Job, raw: unknown, picked: Upload[]): Promise<void> {
    const text = typeof raw === "string" ? raw.trim() : "";
    if (text.length > NOTE_MAX) throw new JobRequestError(`замітка довша за ${NOTE_MAX} символів`);
    if (picked.length > NOTE_SHOTS_MAX) throw new JobRequestError(`за раз можна додати ${NOTE_SHOTS_MAX} картинок`);
    // Порожня замітка без картинок — це натиснута кнопка й нічого більше.
    if (!text && picked.length === 0) throw new JobRequestError("напишіть замітку або додайте картинку");
    for (const file of picked) {
      const ext = path.extname(file.name).toLowerCase();
      if (!IMAGE_EXTS.includes(ext)) throw new JobRequestError(`картинка має бути ${IMAGE_EXTS.join(", ")}`);
      if (file.size > IMAGE_MAX_BYTES) throw new JobRequestError(`${file.name}: більша за 25 МБ`);
    }

    const shots = await this.saveShots(job, picked);
    this.notes.add(job.id, text, shots);
    this.journal.stateChanged(job.id);
  }

  /** Знімок до замітки більше ніде не використовується — файли стираються. */
  async remove(jobId: string, noteId: string): Promise<void> {
    const removed = this.notes.delete(jobId, noteId);
    if (!removed) throw new JobRequestError("немає такої замітки", 404);
    for (const shot of removed.shots) await unlink(shot).catch(() => {});
    this.journal.stateChanged(jobId);
  }

  /** Тека — за id задачі: slug з'являється аж на кроці сценарію, а замітку лишають і до нього. */
  private async saveShots(job: Job, picked: Upload[]): Promise<string[]> {
    const dir = path.join(this.apps.ofJob(job).out, "notes", job.id);
    const shots: string[] = [];
    try {
      if (picked.length) await mkdir(dir, { recursive: true });
      for (const [i, file] of picked.entries()) {
        const target = path.join(dir, `note-${Date.now()}-${i + 1}${path.extname(file.name).toLowerCase()}`);
        await writeFile(target, file.bytes);
        shots.push(target);
      }
    } catch (error) {
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    }
    return shots;
  }
}
