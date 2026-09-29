import { Injectable, Logger } from "@nestjs/common";
import type { AppInstall } from "@ycb/contracts";
import { appRel, VIDEO_ROOT } from "../../../../platform/config";
import { run } from "../../../../platform/process";

/** Досить, щоб бачити рух і причину відмови. */
const LOG_LINES = 30;
const INSTALL_TIMEOUT_MS = 30 * 60_000;

/**
 * Залежності відео-аппи — `npm install` у фоні: хвилини роботи й сотні
 * мегабайтів. Вони спільні для всіх каналів, тож і установка одна: на свіжій
 * машині без `setup.ps1` чи після руками стертого `node_modules`.
 * `YCB_NO_INSTALL=1` — для тестів.
 */
@Injectable()
export class VideoAppInstaller {
  private readonly logger = new Logger("VideoApps");
  private current: AppInstall = VideoAppInstaller.idle();

  state(): AppInstall {
    return this.current;
  }

  install(): AppInstall {
    if (this.current.running) return this.current;

    const state: AppInstall = { ...VideoAppInstaller.idle(), running: true, startedAt: Date.now() };
    this.current = state;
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

    const rel = appRel(VIDEO_ROOT);
    void run("npm", ["install", "--no-audit", "--no-fund"], {
      cwd: VIDEO_ROOT,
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
        this.logger.log(state.error ? `${rel}: ${state.error}` : `${rel}: залежності встановлено`);
      });
    return state;
  }

  private static idle(): AppInstall {
    return { running: false, startedAt: null, finishedAt: null, error: null, log: [] };
  }
}
