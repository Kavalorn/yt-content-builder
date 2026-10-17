import { Injectable } from "@nestjs/common";
import { config } from "../../../../platform/config";
import { run } from "../../../../platform/process";
import { ClaudeAuthError } from "../../domain/claude-code/claude-auth.error";
import type { SignInProblem } from "../../domain/claude-code/claude-login";
import type { ModelResult } from "../../domain/engine/model-engine";
import { ClaudeCodeCommand, type ClaudeCommandFlags } from "./claude-code.command";
import { ClaudeUsageStore } from "../usage/claude-usage.store";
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
  /** Останній виклик, що впав на вході, — поки після нього не було вдалого. */
  private signedOut: SignInProblem | null = null;

  constructor(private readonly usage: ClaudeUsageStore) {}

  isBusy(): boolean {
    return this.running > 0;
  }

  signInProblem(): SignInProblem | null {
    return this.signedOut;
  }

  /**
   * Кожен виклик заодно приносить ліміти підписки (`rate_limit_event`): так
   * панель знає, скільки лишилось, без жодного окремого запиту.
   */
  async run(request: ClaudeRunRequest): Promise<ModelResult> {
    const reader = new ClaudeStreamReader({ ...request, onRateLimit: (info) => this.usage.observe(info) });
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
      const result = reader.result(exit);
      this.signedOut = null;
      return result;
    } catch (error) {
      if (error instanceof ClaudeAuthError) this.signedOut = { message: error.message, at: Date.now() };
      throw error;
    } finally {
      this.running -= 1;
    }
  }
}
