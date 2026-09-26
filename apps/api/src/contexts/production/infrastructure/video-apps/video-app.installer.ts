import { Injectable, Logger } from "@nestjs/common";
import type { AppInstall } from "@ycb/contracts";
import type { VideoApp } from "../../../../platform/config";
import { run } from "../../../../platform/process";

/** Досить, щоб бачити рух і причину відмови. */
const LOG_LINES = 30;
const INSTALL_TIMEOUT_MS = 30 * 60_000;

/**
 * Залежності аппи — `npm install` у фоні: хвилини роботи й сотні мегабайтів.
 * `YCB_NO_INSTALL=1` — для тестів.
 */
@Injectable()
export class VideoAppInstaller {
  private readonly logger = new Logger("VideoApps");
  private readonly installs = new Map<string, AppInstall>();

  state(app: VideoApp): AppInstall {
    return this.installs.get(app.root) ?? VideoAppInstaller.idle();
  }

  install(app: VideoApp): AppInstall {
    const current = this.installs.get(app.root);
    if (current?.running) return current;

    const state: AppInstall = { ...VideoAppInstaller.idle(), running: true, startedAt: Date.now() };
    this.installs.set(app.root, state);
    const keep = (line: string) => {
      const text = line.trim();
      if (!text) return;
      state.log.push(text);
      if (state.log.length > LOG_LINES) state.log.splice(0, state.log.length - LOG_LINES);
    };

    if (process.env.YCB_NO_INSTALL === "1") {
      keep("установку вимкнено (YCB_NO_INSTALL=1)");
      Object.assign(state, { running: false, finishedAt: Date.now() });
      return state;
    }

    void run("npm", ["install", "--no-audit", "--no-fund"], {
      cwd: app.root,
      shell: true,
      timeoutMs: INSTALL_TIMEOUT_MS,
      onStdout: keep,
      onStderr: keep,
    })
      .then((res) => {
        if (res.code !== 0) state.error = `npm install завершився з кодом ${res.code}`;
      })
      .catch((error: unknown) => {
        state.error = error instanceof Error ? error.message : String(error);
      })
      .finally(() => {
        state.running = false;
        state.finishedAt = Date.now();
        this.logger.log(state.error ? `${app.rel}: ${state.error}` : `${app.rel}: залежності встановлено`);
      });
    return state;
  }

  private static idle(): AppInstall {
    return { running: false, startedAt: null, finishedAt: null, error: null, log: [] };
  }
}
