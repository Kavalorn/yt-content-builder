import { readdir, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import type { PurgePlan, PurgeResult, PurgeTarget } from "@ycb/contracts";
import { musicProject, ttsProject, type VideoApp } from "../../../platform/config";
import { readText, writeFile } from "../../../platform/files";
import { SessionTranscriptService } from "../../assistant/public-api";
import type { Job, JobState } from "../domain/job";
import { VideoNaming } from "../domain/naming";
import { RemotionRegistry } from "../domain/remotion-registry";
import { JobRepository } from "../infrastructure/persistence/job.repository";
import { VideoAppDirectory } from "../infrastructure/video-apps/video-app.directory";
import { SceneWorkspace } from "./scenes/scene-workspace";

/** Тека сцен іде останньою: до неї треба зняти реєстрацію в Root.tsx. */
const SCENES_LABEL = "сцени Remotion";

type Candidate = { label: string; path: string };

/**
 * Видалення відео разом із тим, що воно лишило в чужих проєктах: ассети,
 * аудіо, тека сцен, проєкт озвучки. `Root.tsx` і конституція правляться, а
 * тека сцен видаляється лише після того, як реєстрацію знято й перевірено.
 */
@Injectable()
export class PurgeService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly apps: VideoAppDirectory,
    private readonly sessions: SessionTranscriptService,
  ) {}

  async plan(job: Job): Promise<Omit<PurgePlan, "running">> {
    const app = this.apps.ofJob(job);
    const { list, kept } = await this.candidates(job, this.jobs.state(job.id));
    const targets: PurgeTarget[] = [];
    const seen = new Set<string>();

    for (const item of list) {
      const key = path.resolve(item.path).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      if (!PurgeService.insideManaged(item.path, app)) {
        kept.push(`${item.path} — поза межами керованих проєктів`);
        continue;
      }
      const info = await PurgeService.measure(item.path);
      if (info) targets.push({ label: item.label, path: item.path, kind: info.kind, bytes: info.bytes });
    }

    const edits = job.composition_id
      ? [
          { label: "зняти реєстрацію композиції", path: path.join(app.src, "Root.tsx") },
          { label: "прибрати запис про відео", path: app.claudeMd },
        ]
      : [];
    return { targets, edits, kept, bytes: targets.reduce((sum, t) => sum + t.bytes, 0) };
  }

  async purge(job: Job): Promise<PurgeResult> {
    const plan = await this.plan(job);
    const app = this.apps.ofJob(job);
    const result: PurgeResult = { removed: [], edited: [], failed: [], notes: [...plan.kept] };
    const scenesUnlocked = await this.unregister(job, app, result);

    for (const target of plan.targets) {
      if (target.label === SCENES_LABEL && !scenesUnlocked) continue;
      try {
        await rm(target.path, { recursive: true, force: true });
        result.removed.push(target.path);
      } catch (err) {
        result.failed.push({ path: target.path, error: (err as Error).message });
      }
    }
    return result;
  }

  /** `false` — Root.tsx усе ще посилається на теку сцен, і її чіпати не можна. */
  private async unregister(job: Job, app: VideoApp, result: PurgeResult): Promise<boolean> {
    const slug = job.slug;
    const compositionId = job.composition_id;
    if (!slug || !compositionId) return true;

    const unlocked = await PurgeService.edit(path.join(app.src, "Root.tsx"), (text) =>
      RemotionRegistry.stripComposition(text, slug, compositionId),
    );
    if (unlocked) result.edited.push(`Root.tsx — композицію ${compositionId} знято з реєстрації`);
    else result.notes.push(`Root.tsx усе ще посилається на src/${slug}/ — теку сцен лишено, зніміть реєстрацію вручну`);

    if (await PurgeService.edit(app.claudeMd, (text) => RemotionRegistry.stripVideoSection(text, compositionId))) {
      result.edited.push("CLAUDE.md — запис про відео прибрано");
    } else {
      result.notes.push("у CLAUDE.md запис про це відео не знайшовся");
    }
    return unlocked;
  }

  private async candidates(job: Job, state: JobState): Promise<{ list: Candidate[]; kept: string[] }> {
    const app = this.apps.ofJob(job);
    const list: Candidate[] = [...PurgeService.videoFiles(app, state), ...PurgeService.slugFiles(app, job.slug)];
    const kept: string[] = [];

    // Картинки заміток — за id задачі: замітку лишають і до появи slug.
    list.push({ label: "картинки заміток", path: path.join(app.out, "notes", job.id) });
    if (state.renderPath) list.push({ label: "рендер", path: state.renderPath });

    // Каталог Ace-Step спільний: лише згенероване під це відео й нікому більше не потрібне.
    if (state.musicWav) {
      if (job.music_mode !== "generate") kept.push(`${state.musicWav} — трек узятий із каталогу, а не згенерований`);
      else if (this.jobs.trackUsedByOthers(job.id, state.musicWav)) kept.push(`${state.musicWav} — цей трек обрала інша задача`);
      else list.push({ label: "згенерована підкладка", path: state.musicWav });
    }

    for (const [label, sid] of [
      ["стрічка «сценарій»", job.script_session_id],
      ["стрічка «сцени»", job.scenes_session_id],
    ] as const) {
      const file = sid ? await this.sessions.locate(sid) : null;
      if (file) list.push({ label, path: file });
    }
    return { list, kept };
  }

  private static videoFiles(app: VideoApp, state: JobState): Candidate[] {
    if (state.videoNo === undefined) return [];
    const dir = VideoNaming.dirName(state.videoNo);
    return [
      { label: "ассети та сценарій", path: VideoNaming.assetsDir(app, state.videoNo) },
      { label: "завантажені ассети", path: path.join(app.root, "public", "resources", dir) },
      { label: "проєкт озвучки", path: path.join(ttsProject.outputProjects, dir) },
    ];
  }

  private static slugFiles(app: VideoApp, slug: string | null): Candidate[] {
    if (!slug) return [];
    return [
      { label: "голос у public/", path: path.join(app.publicAudio, `${slug}-voice.wav`) },
      { label: "підкладка у public/", path: path.join(app.publicAudio, `${slug}-bed.mp3`) },
      // Лишки кроку сцен, що знімав кадр на акт для перегляду.
      { label: "кадри (старі)", path: path.join(app.out, "stills", slug) },
      { label: "позначка сцен", path: SceneWorkspace.donePath(app, slug) },
      // Лишки старого кроку мініатюри, що малював її Remotion'ом.
      { label: "матеріали мініатюри (старі)", path: path.join(app.root, "public", "thumb", slug) },
      { label: "мініатюри", path: path.join(app.out, "thumbs", slug) },
      { label: "знімки до правок", path: path.join(app.out, "fixes", slug) },
      { label: "рендер", path: path.join(app.out, `${slug}.mp4`) },
      { label: SCENES_LABEL, path: path.join(app.src, slug) },
    ];
  }

  /** Лише всередині керованих проєктів і ніколи сам корінь. */
  private static insideManaged(target: string, app: VideoApp): boolean {
    const resolved = path.resolve(target).toLowerCase();
    const roots = [app.root, ttsProject.root, musicProject.root, path.join(os.homedir(), ".claude", "projects")].map((p) =>
      path.resolve(p).toLowerCase(),
    );
    return roots.some((root) => resolved !== root && resolved.startsWith(root + path.sep));
  }

  private static async measure(target: string): Promise<{ kind: "dir" | "file"; bytes: number } | null> {
    let info: Awaited<ReturnType<typeof stat>>;
    try {
      info = await stat(target);
    } catch {
      return null;
    }
    if (info.isFile()) return { kind: "file", bytes: info.size };
    if (!info.isDirectory()) return null;

    let bytes = 0;
    try {
      for (const entry of await readdir(target, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        try {
          bytes += (await stat(path.join(entry.parentPath, entry.name))).size;
        } catch {
          // Зник між обходом і виміром.
        }
      }
    } catch {
      // Нехай розмір буде нульовим, ніж план не збереться.
    }
    return { kind: "dir", bytes };
  }

  /** `false` — трансформація не змогла. */
  private static async edit(file: string, transform: (text: string) => string | null): Promise<boolean> {
    const original = await readText(file).catch(() => null);
    if (original === null) return false;
    const next = transform(original);
    if (next === null) return false;
    if (next !== original) await writeFile(file, next);
    return true;
  }
}
