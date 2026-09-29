import { Injectable } from "@nestjs/common";
import type { VideoApp } from "../../../../platform/config";
import { run } from "../../../../platform/process";
import { RemotionProject, RemotionTemp } from "../../../media/public-api";
import { VideoAppRules } from "../../domain/video-app";

const LINT_TIMEOUT_MS = 900_000;
const STILL_TIMEOUT_MS = 600_000;
const FPS = 30;

export type CliResult = { ok: boolean; output: string };

/** Лінт теки каналу й окремі кадри композиції — тим самим CLI, що й рендер. */
@Injectable()
export class RemotionCli {
  /** Та сама команда, яку промпт сцен дає моделі: інакше «у мене проходить» розходилось би з кроком. */
  async lint(app: VideoApp, signal: AbortSignal): Promise<CliResult> {
    const res = await run(VideoAppRules.LINT, [], { cwd: app.root, shell: true, signal, timeoutMs: LINT_TIMEOUT_MS });
    return { ok: res.code === 0, output: `${res.stdout}\n${res.stderr}`.trim() };
  }

  async still(app: VideoApp, compositionId: string, file: string, atSec: number, signal: AbortSignal): Promise<CliResult> {
    const { entry, publicDir } = RemotionProject.args(app);
    const frame = String(Math.round(atSec * FPS));
    const res = await run("npx", ["remotion", "still", entry, compositionId, file, publicDir, "--frame", frame], {
      cwd: RemotionProject.cwd,
      env: RemotionTemp.env(app),
      shell: true,
      signal,
      timeoutMs: STILL_TIMEOUT_MS,
    });
    return { ok: res.code === 0, output: `${res.stderr || res.stdout}` };
  }
}
