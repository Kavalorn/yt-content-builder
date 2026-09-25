import { config } from "../../../../platform/config";
import { Shell } from "./shell";

export type ClaudeCommandFlags = {
  model?: string;
  effort?: string;
  sessionId?: string;
  appendSystemPrompt?: string;
  addDirs?: string[];
  /**
   * Які вбудовані інструменти взагалі є в сесії; порожній список — жодного.
   * `allowedTools` лише знімає питання дозволу, а в `bypassPermissions` їх і так немає.
   */
  tools?: string[];
  allowedTools?: string[];
  /** Опис кожного інструмента перечитується на кожному ході — зайві коштують грошей. */
  disallowedTools?: string[];
  /** Налаштування на один виклик: так вимикаються розширені міркування. */
  settings?: Record<string, unknown>;
  /** Не тягнути MCP-сервери акаунта: вони роздувають системний промпт. */
  strictMcpConfig?: boolean;
};

/** Headless-виклик: промпт іде через stdin, події — потоком stream-json. */
export class ClaudeCodeCommand {
  static build(flags: ClaudeCommandFlags): string {
    const q = Shell.quote;
    const parts = [
      q(config.claude.bin),
      "-p",
      "--output-format stream-json",
      "--include-partial-messages",
      "--verbose",
      `--permission-mode ${config.claude.permissionMode}`,
    ];

    if (flags.tools) parts.push(`--tools ${q(flags.tools.join(","))}`);
    if (flags.allowedTools?.length) parts.push(`--allowedTools ${q(flags.allowedTools.join(" "))}`);
    if (flags.disallowedTools?.length) parts.push(`--disallowedTools ${q(flags.disallowedTools.join(" "))}`);
    if (flags.strictMcpConfig) parts.push("--strict-mcp-config");
    if (flags.sessionId) parts.push(`--session-id ${q(flags.sessionId)}`);
    if (flags.model) parts.push(`--model ${q(flags.model)}`);
    if (flags.effort) parts.push(`--effort ${q(flags.effort)}`);
    if (flags.appendSystemPrompt) parts.push(`--append-system-prompt ${q(flags.appendSystemPrompt)}`);
    if (flags.settings) parts.push(`--settings ${q(JSON.stringify(flags.settings))}`);
    for (const dir of flags.addDirs ?? []) parts.push(`--add-dir ${q(dir)}`);

    return parts.join(" ");
  }
}
