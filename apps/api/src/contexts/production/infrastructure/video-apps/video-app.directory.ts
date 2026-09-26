import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import type { VideoAppInfo } from "@ycb/contracts";
import { APPS_DIR, config, defaultVideoApp, videoAppAt, type VideoApp } from "../../../../platform/config";
import type { Job } from "../../domain/job";
import { VideoAppRules, type AppKit } from "../../domain/video-app";
import { VideoAppInstaller } from "./video-app.installer";

/** Більше — це вже не конституція, а книжка, і платить за неї кожен хід моделі. */
const CONSTITUTION_MAX = 200_000;

export type AppBinding = { id: string; title: string; app: string | null };

/**
 * Відео-аппи на диску: окремі Remotion-проєкти зі своїм стилем і
 * конституцією. Канал обирає свою; заведене відео пам'ятає, де його файли.
 */
@Injectable()
export class VideoAppDirectory {
  constructor(private readonly installer: VideoAppInstaller) {}

  ofJob(job: Pick<Job, "video_app">): VideoApp {
    return videoAppAt(job.video_app ?? config.video.app);
  }

  /**
   * `null` — теку можна зробити аппою каналу. Лише сусідня `video-*` або
   * аппа з конфігу: туди конвеєр пише сцени й рендер.
   */
  problem(target: string): string | null {
    const app = videoAppAt(target);
    const allowed =
      app.root === defaultVideoApp.root ||
      (VideoAppDirectory.inside(APPS_DIR, app.root) &&
        path.dirname(app.root) === APPS_DIR &&
        path.basename(app.root).startsWith("video-"));
    if (!allowed) return `аппа має бути текою video-* у ${APPS_DIR}`;
    if (!existsSync(app.root)) return `теки ${app.rel} немає`;
    if (!VideoAppDirectory.isRemotion(app)) return `${app.rel} не схожа на Remotion-проєкт: немає package.json або src/Root.tsx`;
    return null;
  }

  /** Щоразу заново: теку могли завести руками. */
  known(): VideoApp[] {
    const found = new Map<string, VideoApp>([[defaultVideoApp.root, defaultVideoApp]]);
    let names: string[] = [];
    try {
      names = readdirSync(APPS_DIR);
    } catch {
      // Теки немає — лишається аппа з конфігу.
    }
    for (const name of names) {
      if (!name.startsWith("video-")) continue;
      const root = path.join(APPS_DIR, name);
      if (VideoAppDirectory.isDir(root) && !found.has(root)) found.set(root, videoAppAt(root));
    }
    return [...found.values()].sort((a, b) => a.rel.localeCompare(b.rel));
  }

  /** Для перевірки, що файл можна віддати, і для нумерації відео. */
  knownRoots(): string[] {
    return this.known().map((a) => a.root);
  }

  /** Прив'язана аппа може лежати поза пошуком — тоді її однаково видно. */
  list(bindings: AppBinding[]): VideoAppInfo[] {
    const apps = this.known();
    for (const binding of bindings) {
      if (!binding.app) continue;
      const app = videoAppAt(binding.app);
      if (!apps.some((a) => a.root === app.root)) apps.push(app);
    }
    return apps.map((app) => this.info(app, bindings));
  }

  readConstitution(app: VideoApp): string {
    try {
      return readFileSync(app.claudeMd, "utf8");
    } catch {
      return "";
    }
  }

  writeConstitution(app: VideoApp, text: string): void {
    const problem = this.problem(app.root);
    if (problem) throw new Error(problem);
    if (text.length > CONSTITUTION_MAX) throw new Error("конституція задовга");
    writeFileSync(app.claudeMd, text);
  }

  /** Форма композиції — з готового відео тієї ж аппи: приклад із чужої вчив би чужого стилю. */
  kit(app: VideoApp): AppKit {
    let manifest: { example: string | null } = { example: null };
    try {
      manifest = VideoAppRules.readManifest(JSON.parse(readFileSync(path.join(app.root, "ycb.json"), "utf8")));
    } catch {
      // Маніфесту немає — це нормально.
    }

    const made = VideoAppDirectory.compositions(app);
    const pinned = manifest.example && made.some((c) => c.slug === manifest.example) ? manifest.example : null;
    const latest = made.sort((a, b) => b.at - a.at)[0]?.slug ?? null;
    const files = VideoAppDirectory.sharedFiles(app);

    return {
      example: pinned ?? latest,
      plumbing: VideoAppRules.PLUMBING.every((name) => files.includes(name)),
      fileBound: VideoAppDirectory.fileBound(app, files),
    };
  }

  private info(app: VideoApp, bindings: AppBinding[]): VideoAppInfo {
    const exists = existsSync(app.root);
    const remotion = exists && VideoAppDirectory.isRemotion(app);
    const ready = remotion && VideoAppDirectory.installed(app);
    const install = this.installer.state(app);
    return {
      path: app.rel,
      name: path.basename(app.root),
      exists,
      remotion,
      installed: ready,
      install,
      videos: VideoAppDirectory.compositions(app).length,
      constitution: existsSync(app.claudeMd),
      isDefault: app.root === defaultVideoApp.root,
      channels: bindings
        .filter((b) => b.app && videoAppAt(b.app).root === app.root)
        .map(({ id, title }) => ({ id, title })),
      problem: !exists
        ? "теки немає"
        : !remotion
          ? "не схожа на Remotion-проєкт"
          : install.running
            ? null
            : !ready
              ? "залежності не встановлено"
              : null,
    };
  }

  /** Композиції — теки в `src/` із `timeline.ts` і `Main.tsx`. */
  private static compositions(app: VideoApp): { slug: string; at: number }[] {
    let names: string[] = [];
    try {
      names = readdirSync(app.src);
    } catch {
      return [];
    }
    return names.flatMap((slug) => {
      if (!existsSync(path.join(app.src, slug, "timeline.ts"))) return [];
      try {
        return [{ slug, at: statSync(path.join(app.src, slug, "Main.tsx")).mtimeMs }];
      } catch {
        return [];
      }
    });
  }

  /** `.package-lock.json` npm пише наприкінці вдалої установки: обірвана його не лишає. */
  private static installed(app: VideoApp): boolean {
    return (
      existsSync(path.join(app.root, "node_modules", "@remotion", "cli", "package.json")) &&
      existsSync(path.join(app.root, "node_modules", ".package-lock.json"))
    );
  }

  private static sharedFiles(app: VideoApp): string[] {
    try {
      return readdirSync(path.join(app.src, "shared"));
    } catch {
      return [];
    }
  }

  /** Спільні компоненти, що читають `public/resources/`, — на відео без ресурсів упадуть на рендері. */
  private static fileBound(app: VideoApp, files: string[]): string[] {
    const shared = path.join(app.src, "shared");
    return files
      .filter((name) => /\.tsx?$/.test(name))
      .filter((name) => {
        try {
          return readFileSync(path.join(shared, name), "utf8").includes("resources/");
        } catch {
          return false;
        }
      })
      .map((name) => name.replace(/\.tsx?$/, ""))
      .sort();
  }

  private static isRemotion(app: VideoApp): boolean {
    return existsSync(path.join(app.root, "package.json")) && existsSync(path.join(app.src, "Root.tsx"));
  }

  private static isDir(root: string): boolean {
    try {
      return statSync(root).isDirectory();
    } catch {
      return false;
    }
  }

  private static inside(parent: string, child: string): boolean {
    const rel = path.relative(parent, child);
    return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
  }
}
