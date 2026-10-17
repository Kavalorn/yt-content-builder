import { Injectable } from "@nestjs/common";
import os from "node:os";
import { config } from "../../../../platform/config";
import { run } from "../../../../platform/process";
import type { LoginProcess, SignInProblem } from "../../domain/claude-code/claude-login";
import type { ClaudeRegistry } from "../../domain/claude-code/claude-registry";
import type { BinaryStamp, CliModels } from "../../domain/claude-code/cli-models";
import type { ClaudeCodeInstallation, CliUpdateResult } from "../../domain/ports/claude-code-installation.port";
import { ClaudeCodeBinary } from "./claude-code.binary";
import { ClaudeCodeCli } from "./claude-code.cli";
import { ClaudeCodeLogin } from "./claude-code.login";
import { ClaudeCodeHandshake } from "./claude-code.handshake";
import { Shell } from "./shell";

const VERSION_TIMEOUT_MS = 30_000;
const UPDATE_TIMEOUT_MS = 10 * 60_000;

/** Запуски — у тимчасовій теці: налаштування жодного проєкту тут ні до чого. */
@Injectable()
export class LocalClaudeCodeInstallation implements ClaudeCodeInstallation {
  constructor(
    private readonly cli: ClaudeCodeCli,
    private readonly handshake: ClaudeCodeHandshake,
    private readonly binary: ClaudeCodeBinary,
    private readonly signIn: ClaudeCodeLogin,
  ) {}

  /** `2.1.270 (Claude Code)` → `2.1.270`. */
  async version(): Promise<string | null> {
    try {
      const res = await run(`${this.bin()} --version`, undefined, {
        shell: true,
        timeoutMs: VERSION_TIMEOUT_MS,
        cwd: os.tmpdir(),
      });
      return res.stdout.match(/\d+\.\d+\.\d+/)?.[0] ?? null;
    } catch {
      return null;
    }
  }

  locateBinary(): Promise<BinaryStamp | null> {
    return this.binary.locate();
  }

  readRegistry(file: string): Promise<ClaudeRegistry> {
    return this.binary.readRegistry(file);
  }

  listModels(): Promise<CliModels> {
    return this.handshake.listModels();
  }

  /** `claude update` сам визначає, як його встановлено; запущений виклик доживає на старому файлі. */
  async update(): Promise<CliUpdateResult> {
    try {
      const res = await run(`${this.bin()} update`, undefined, {
        shell: true,
        timeoutMs: UPDATE_TIMEOUT_MS,
        cwd: os.tmpdir(),
      });
      return { ok: res.code === 0, output: `${res.stdout}\n${res.stderr}`.trim() };
    } catch (error) {
      return { ok: false, output: error instanceof Error ? error.message : String(error) };
    }
  }

  isBusy(): boolean {
    return this.cli.isBusy();
  }

  login(): LoginProcess {
    return this.signIn.start();
  }

  signInProblem(): SignInProblem | null {
    return this.cli.signInProblem();
  }

  private bin(): string {
    return Shell.quote(config.claude.bin);
  }
}
