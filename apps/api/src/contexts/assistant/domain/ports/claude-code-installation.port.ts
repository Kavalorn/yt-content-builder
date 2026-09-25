import type { ClaudeRegistry } from "../claude-code/claude-registry";
import type { BinaryStamp, CliModels } from "../claude-code/cli-models";

export type CliUpdateResult = { ok: boolean; output: string };

/** Встановлений Claude Code: що він знає про моделі й чи зайнятий роботою. */
export abstract class ClaudeCodeInstallation {
  abstract version(): Promise<string | null>;
  abstract locateBinary(): Promise<BinaryStamp | null>;
  abstract readRegistry(file: string): Promise<ClaudeRegistry>;
  abstract listModels(): Promise<CliModels>;
  abstract update(): Promise<CliUpdateResult>;
  abstract isBusy(): boolean;
}
