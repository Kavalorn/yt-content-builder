import { Injectable } from "@nestjs/common";
import type { Profile } from "@ycb/contracts";
import { config } from "../../../../platform/config";
import type { CallSpec, ModelEngine, ModelResult, ToolKit } from "../../domain/engine/model-engine";
import { ClaudeCodeCli } from "./claude-code.cli";

/**
 * Інструменти, якими конвеєр не користується. Заміряно: без них і без MCP
 * системний промпт — 16 тис. токенів замість 30 тис. на кожному ході.
 * `Task` окремо шкідливий: підагент множить вартість власним контекстом.
 */
const UNUSED_TOOLS = [
  "Task",
  "Artifact",
  "CronCreate",
  "CronDelete",
  "CronList",
  "DesignSync",
  "EnterWorktree",
  "ExitWorktree",
  "ListAgents",
  "Monitor",
  "NotebookEdit",
  "PowerShell",
  "PushNotification",
  "RemoteTrigger",
  "ReportFindings",
  "ScheduleWakeup",
  "SendMessage",
  "TaskOutput",
  "TaskStop",
];

const WEB_TOOLS = ["WebSearch", "WebFetch"];

/** Claude по підписці — лише через власний CLI. */
@Injectable()
export class ClaudeCodeEngine implements ModelEngine {
  readonly id = "cli" as const;

  constructor(private readonly cli: ClaudeCodeCli) {}

  run(profile: Profile, spec: CallSpec): Promise<ModelResult> {
    return this.cli.run({
      prompt: spec.prompt,
      cwd: spec.cwd,
      model: profile.model,
      effort: profile.effort ?? undefined,
      addDirs: spec.addDirs,
      sessionId: spec.sessionId,
      appendSystemPrompt: spec.appendSystemPrompt,
      // «Без інструментів» — буквально: у промпті такого виклику буває чужий текст.
      // З мережею — лише пошук і читання сторінок, як і під pi.
      tools: spec.tools === "none" ? (spec.web ? WEB_TOOLS : []) : undefined,
      allowedTools: spec.tools === "none" && spec.web ? WEB_TOOLS : ClaudeCodeEngine.allowedTools(spec.tools),
      disallowedTools: spec.web ? UNUSED_TOOLS : [...UNUSED_TOOLS, ...WEB_TOOLS],
      settings: spec.thinking === false ? { alwaysThinkingEnabled: false } : undefined,
      strictMcpConfig: true,
      timeoutMs: spec.timeoutMs ?? config.claude.timeoutMs,
      signal: spec.signal,
      onText: spec.onText,
      onTool: spec.onTool,
      onToolResult: spec.onToolResult,
      onProgress: spec.onProgress,
    });
  }

  private static allowedTools(kit: ToolKit): string[] | undefined {
    if (kit === "none") return [];
    if (kit === "read-only") return ["Read"];
    return undefined;
  }
}
