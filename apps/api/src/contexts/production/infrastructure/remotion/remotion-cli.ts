import { Injectable } from "@nestjs/common";
import type { VideoApp } from "../../../../platform/config";
import { run } from "../../../../platform/process";
import { VideoAppRules } from "../../domain/video-app";

const LINT_TIMEOUT_MS = 900_000;

export type CliResult = { ok: boolean; output: string };

/** Лінт теки каналу — тією ж командою, що й у моделі сцен. */
@Injectable()
export class RemotionCli {
  /** Та сама команда, яку промпт сцен дає моделі: інакше «у мене проходить» розходилось би з кроком. */
  async lint(app: VideoApp, signal: AbortSignal): Promise<CliResult> {
    const res = await run(VideoAppRules.LINT, [], { cwd: app.root, shell: true, signal, timeoutMs: LINT_TIMEOUT_MS });
    return { ok: res.code === 0, output: `${res.stdout}\n${res.stderr}`.trim() };
  }
}
