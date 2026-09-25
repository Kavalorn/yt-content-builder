import type { Profile } from "@ycb/contracts";
import { config } from "../../../../platform/config";
import type { CallSpec, ModelEngine, ModelResult } from "../../domain/ports/model-engine.port";
import { runClaude } from "./claude-cli";

/**
 * Claude по підписці — через власний CLI, і тільки так.
 *
 * Рушій нічого не вигадує: він перекладає загальний опис виклику в прапорці
 * `claude` і віддає результат у спільній формі. Уся робота лишилась там, де й
 * була, — у `claude-cli.ts`.
 */

/**
 * Інструменти, яких у наших викликах не буде ніколи.
 *
 * Опис кожного інструмента лежить у системному промпті, а системний промпт
 * читається на КОЖНОМУ ході — на кроці сцен їх під сотню. Тож інструмент, яким
 * не скористались жодного разу, все одно оплачується сотню разів.
 *
 * Заміряно на порожньому виклику: як є — 41 інструмент і 29 730 токенів
 * системного промпту; з цим списком і `--strict-mcp-config` — 9 інструментів і
 * 16 311. Тринадцять тисяч токенів на хід за те, чим конвеєр не користується:
 * конектори облікового запису (Google Drive приїжджає в headless сам собою),
 * керування іншими сесіями, крони, воркдері, нотифікації.
 *
 * `Task` тут окремо шкідливий: підагент заводить власний контекст поверх нашого
 * й множить вартість там, де ділити роботу нема на що.
 *
 * Список належить рушієві, а не крокові: він описує шум цього CLI, і крокові
 * знати про нього нема потреби — він каже, що йому потрібно, а не чого не треба.
 */
const NOISE = [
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

const WEB = ["WebSearch", "WebFetch"];

export class CliEngine implements ModelEngine {
  readonly id = "cli" as const;

  async run(profile: Profile, spec: CallSpec): Promise<ModelResult> {
    const web = spec.web ?? false;

    // `read-only` — це «подивись на файли й кадри»: саме так крок мініатюри
    // відкриває еталони стилю, і більше йому нічого не треба.
    const allowedTools = spec.tools === "none" ? [] : spec.tools === "read-only" ? ["Read"] : undefined;

    return runClaude({
      prompt: spec.prompt,
      cwd: spec.cwd,
      model: profile.model,
      effort: profile.effort ?? undefined,
      addDirs: spec.addDirs,
      sessionId: spec.sessionId,
      appendSystemPrompt: spec.appendSystemPrompt,
      // «Без інструментів» — буквально: порожній дозвіл їх не вимикає, а в
      // промпті такого виклику буває чужий текст (стаття для короткого змісту).
      tools: spec.tools === "none" ? [] : undefined,
      // Окремого прапорця на міркування в CLI немає — лише налаштування.
      settings: spec.thinking === false ? { alwaysThinkingEnabled: false } : undefined,
      allowedTools,
      disallowedTools: web ? NOISE : [...NOISE, ...WEB],
      strictMcpConfig: true,
      timeoutMs: spec.timeoutMs ?? config.claude.timeoutMs,
      signal: spec.signal,
      onText: spec.onText,
      onTool: spec.onTool,
      onToolResult: spec.onToolResult,
      onLive: spec.onLive,
    });
  }
}
