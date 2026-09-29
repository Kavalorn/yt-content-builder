import { readdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { ttsProject } from "../../../platform/config";
import type { Job } from "../domain/job";
import { VideoNaming } from "../domain/naming";
import { JobRepository } from "../infrastructure/persistence/job.repository";
import { VideoAppDirectory } from "../infrastructure/video-apps/video-app.directory";

/** Номер відео й ім'я задачі на диску: правила — у домені, тут їх застосування. */
@Injectable()
export class JobNamingService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly apps: VideoAppDirectory,
  ) {}

  /**
   * Один ряд на всі канали й на проєкт озвучки: `yt-video-<N>` там ім'я теки
   * з чанками, і зайнятий номер затер би чужі.
   */
  async nextVideoNo(): Promise<number> {
    const found = await Promise.all([
      ...this.apps.knownRoots().map((root) => JobNamingService.maxVideoNo(path.join(root, "base_assets"))),
      JobNamingService.maxVideoNo(ttsProject.outputProjects),
    ]);
    return Math.max(0, ...found) + 1;
  }

  /**
   * Ім'я заводиться, щойно потрібна тека (мініатюру приносять і до сценарію).
   * Назву після створення ніхто не міняє, тож це безпечно. `fallback` — для
   * назв без жодної латинської літери.
   */
  ensureSlug(job: Job, fallback?: string): string {
    if (job.slug) return job.slug;
    const slug = VideoNaming.slugify(job.title) || fallback || `job-${job.id.slice(0, 8)}`;
    const compositionId = VideoNaming.pascalCase(slug);
    this.jobs.patch(job.id, { slug, composition_id: compositionId });
    // Той, хто покликав, працює з цим рядком, а не перечитує базу.
    job.slug = slug;
    job.composition_id = compositionId;
    return slug;
  }

  private static async maxVideoNo(dir: string): Promise<number> {
    let entries: string[];
    try {
      entries = await readdir(dir);
    } catch {
      return 0;
    }
    return entries.reduce((max, name) => {
      const m = /^yt-video-(\d+)$/.exec(name);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
  }
}
