import { Injectable } from "@nestjs/common";
import { config } from "../../../../platform/config";
import { run } from "../../../../platform/process";
import type { ModelResult } from "../../domain/engine/model-engine";
import { ClaudeCodeCommand, type ClaudeCommandFlags } from "./claude-code.command";
import { ClaudeStreamReader, type ClaudeStreamListeners } from "./claude-stream.reader";

export type ClaudeRunRequest = ClaudeCommandFlags &
  ClaudeStreamListeners & {
    prompt: string;
    cwd: string;
    timeoutMs?: number;
    signal?: AbortSignal;
  };

@Injectable()
export class ClaudeCodeCli {
  /** Будь-які запущені `claude`, не лише задачні: оновлення CLI чекає, поки їх не стане. */
  private running = 0;

  isBusy(): boolean {
    return this.running > 0;
  }

  async run(request: ClaudeRunRequest): Promise<ModelResult> {
    const reader = new ClaudeStreamReader(request);
    this.running += 1;
    try {
      const exit = await run(ClaudeCodeCommand.build(request), undefined, {
        shell: true,
        cwd: request.cwd,
        stdin: request.prompt,
        signal: request.signal,
        timeoutMs: request.timeoutMs ?? config.claude.timeoutMs,
        onStdout: (line) => reader.readLine(line),
      });
      return reader.result(exit);
    } finally {
      this.running -= 1;
    }
  }
}
