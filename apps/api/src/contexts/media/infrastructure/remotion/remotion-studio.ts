import { Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { config, type VideoApp } from "../../../../platform/config";
import { exists, readText } from "../../../../platform/files";
import { sleep } from "../../../../platform/runtime";
import { RemotionProject } from "./remotion-project";
import { RemotionTemp } from "./remotion-temp";

export type StudioStatus = { running: boolean; url: string; startedAt: number | null; app: string | null };

const START_TIMEOUT_MS = 120_000;
const STOP_TIMEOUT_MS = 15_000;

/**
 * Remotion Studio — перегляд усього відео до рендеру, у iframe панелі.
 * Екземпляр один на сервер: другий з'їв би ядра рендера. Studio бачить лише
 * той канал, з чиєю точкою входу піднятий, тож відео іншого каналу
 * перепідіймає його з його.
 */
@Injectable()
export class RemotionStudio implements OnApplicationShutdown {
  private process: ChildProcess | null = null;
  private startedAt: number | null = null;
  private starting: Promise<string> | null = null;
  private root: string | null = null;
  private rel: string | null = null;

  onApplicationShutdown(): void {
    this.stop();
  }

  url(): string {
    return `http://localhost:${config.studio.port}`;
  }

  async status(): Promise<StudioStatus> {
    const running = await this.isUp();
    return { running, url: this.url(), startedAt: this.startedAt, app: running ? this.rel : null };
  }

  async start(app: VideoApp, slug?: string): Promise<string> {
    if (slug) await RemotionStudio.ensureComplete(app, slug);

    if (this.starting) return this.starting;
    if (await this.isUp()) {
      if (this.root === null || this.root === app.root) return this.url();
      this.stop();
      await this.waitDown();
    }

    this.starting = this.launch(app).finally(() => {
      this.starting = null;
    });
    return this.starting;
  }

  /** Studio тримає під собою бандлер і браузерні воркери; звичайний kill лишає їх. */
  stop(): void {
    const child = this.process;
    this.forget();
    if (!child?.pid) return;
    if (process.platform !== "win32") {
      child.kill("SIGKILL");
      return;
    }
    spawn("taskkill", ["/pid", String(child.pid), "/f", "/t"], { windowsHide: true }).on("error", () =>
      child.kill("SIGKILL"),
    );
  }

  /** Посилання віддаємо лише після збірки бандла — інакше людина дивиться в порожній iframe. */
  private async launch(app: VideoApp): Promise<string> {
    const { entry, publicDir } = RemotionProject.args(app);
    const child = spawn(`npx remotion studio ${entry} ${publicDir} --port ${config.studio.port} --no-open`, {
      cwd: RemotionProject.cwd,
      env: RemotionTemp.env(app),
      shell: true,
      windowsHide: true,
      detached: false,
    });
    child.stdout?.resume();
    child.stderr?.resume();
    child.on("exit", () => {
      if (this.process === child) this.forget();
    });
    this.process = child;
    this.root = app.root;
    this.rel = app.rel;

    const deadline = Date.now() + START_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (await this.isUp()) {
        this.startedAt = Date.now();
        return this.url();
      }
      if (child.exitCode !== null) throw new Error("remotion studio впав на старті");
      await sleep(1000);
    }
    this.stop();
    throw new Error("remotion studio не піднявся за дві хвилини");
  }

  private forget(): void {
    this.process = null;
    this.startedAt = null;
    this.root = null;
    this.rel = null;
  }

  private async isUp(timeoutMs = 1500): Promise<boolean> {
    try {
      return (await fetch(this.url(), { signal: AbortSignal.timeout(timeoutMs) })).ok;
    } catch {
      return false;
    }
  }

  private async waitDown(): Promise<void> {
    const deadline = Date.now() + STOP_TIMEOUT_MS;
    while (Date.now() < deadline && (await this.isUp(500))) await sleep(300);
  }

  /**
   * `Root.tsx` збирає всі композиції разом, тож один відсутній файл сцени валить
   * увесь бандл — і Studio віддає порожню сторінку без пояснень.
   */
  private static async ensureComplete(app: VideoApp, slug: string): Promise<void> {
    const missing = await RemotionStudio.missingScenes(app, slug);
    if (!missing.length) return;
    throw new Error(
      `Композиція зібрана не повністю — Remotion не збере бандл, поки бракує:\n` +
        missing.map((m) => `  • ${m}`).join("\n") +
        `\n\nПерезапустіть крок «Сцени Remotion» — він допише те, чого немає.`,
    );
  }

  private static async missingScenes(app: VideoApp, slug: string): Promise<string[]> {
    const timeline = path.join(app.src, slug, "timeline.ts");
    if (!(await exists(timeline))) return [`src/${slug}/timeline.ts`];

    const missing: string[] = [];
    for (const match of (await readText(timeline)).matchAll(/from\s+"\.\/([^"]+)"/g)) {
      const ref = match[1]!;
      const base = path.join(app.src, slug, ref);
      const found = (await exists(`${base}.tsx`)) || (await exists(`${base}.ts`)) || (await exists(base));
      if (!found) missing.push(`src/${slug}/${ref}`);
    }
    return missing;
  }
}
