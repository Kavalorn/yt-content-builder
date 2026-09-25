import type { ClaudeRegistry } from "./claude-registry";
import type { BinaryStamp, CliModels } from "./cli-models";

/** Остання звірка з Claude Code — зберігається, щоб після перезапуску не чекати CLI. */
export type ClaudeCatalogSnapshot = {
  checkedAt: number;
  version: string | null;
  cli: CliModels;
  registry: ClaudeRegistry | null;
  /** Реєстр перечитується лише тоді, коли змінився сам файл CLI. */
  binary: BinaryStamp | null;
};

export type ClaudeUpdateRecord = { at: number; ok: boolean; note: string };
