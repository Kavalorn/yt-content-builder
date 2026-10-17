import type { LoginProcess, SignInProblem } from "../claude-code/claude-login";
import type { ClaudeRegistry } from "../claude-code/claude-registry";
import type { BinaryStamp, CliModels } from "../claude-code/cli-models";

export type CliUpdateResult = { ok: boolean; output: string };

/** Встановлений Claude Code: що він знає про моделі, чи зайнятий роботою й чи ввійшов в акаунт. */
export abstract class ClaudeCodeInstallation {
  abstract version(): Promise<string | null>;
  abstract locateBinary(): Promise<BinaryStamp | null>;
  abstract readRegistry(file: string): Promise<ClaudeRegistry>;
  abstract listModels(): Promise<CliModels>;
  abstract update(): Promise<CliUpdateResult>;
  abstract isBusy(): boolean;
  abstract login(): LoginProcess;
  abstract signInProblem(): SignInProblem | null;
}
