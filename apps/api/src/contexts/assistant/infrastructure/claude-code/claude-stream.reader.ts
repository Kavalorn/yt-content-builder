import { ProcError, type ProcResult } from "../../../../platform/process";
import { TOOL_OUTCOME_MAX_CHARS, type ModelResult, type ToolOutcome } from "../../domain/engine/model-engine";
import { ClaudeAuthError } from "../../domain/claude-code/claude-auth.error";
import { LimitError } from "../../domain/limits/limit.error";
import type { ModelProgress, ModelUsage } from "../../domain/progress/model-progress";
import { ProgressTracker } from "../../domain/progress/progress-tracker";

type Json = Record<string, unknown>;

export type ClaudeStreamListeners = {
  onText?: (text: string) => void;
  onTool?: (name: string, input: unknown) => void;
  onToolResult?: (name: string, input: unknown, result: ToolOutcome) => void;
  onProgress?: (progress: ModelProgress) => void;
  /** `rate_limit_info` події `rate_limit_event`: ліміти підписки після відповіді моделі. */
  onRateLimit?: (info: unknown) => void;
};

type ContentBlock = {
  type?: string;
  id?: string;
  name?: string;
  input?: unknown;
  text?: string;
  tool_use_id?: string;
  content?: unknown;
  is_error?: boolean;
};

const STDERR_TAIL_LINES = 20;

/** Розбір потоку stream-json одного виклику `claude` у наш результат. */
export class ClaudeStreamReader {
  private final: Json | null = null;
  private model: string | null = null;
  /** `tool_result` каже лише id виклику, тож ім'я й аргументи чекають тут. */
  private readonly pendingTools = new Map<string, { name: string; input: unknown }>();
  private readonly progress: ProgressTracker;

  constructor(private readonly listeners: ClaudeStreamListeners = {}) {
    this.progress = new ProgressTracker(null, listeners.onProgress);
  }

  static toolResultText(content: unknown): string {
    if (typeof content === "string") return content.trim();
    return ClaudeStreamReader.textOf(content).trim();
  }

  /** Потік json-lines інколи б'ється на межі буфера — частковий рядок пропускаємо. */
  readLine(line: string): void {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) return;
    let event: Json;
    try {
      event = JSON.parse(trimmed) as Json;
    } catch {
      return;
    }
    this.handle(event);
  }

  /** Помилка приходить у потоці, а не кодом виходу: він тут нульовий. */
  result(exit: ProcResult): ModelResult {
    const final = this.final;
    if (final === null) {
      const tail = exit.stderr.trim().split("\n").slice(-STDERR_TAIL_LINES).join("\n");
      if (ClaudeAuthError.matches(tail)) throw new ClaudeAuthError(tail);
      throw new ProcError(tail || `claude завершився з кодом ${exit.code} і не віддав result`, exit.code, exit.stderr);
    }
    if (final.is_error) {
      const text = ClaudeStreamReader.errorTextOf(final);
      if (LimitError.matches(text)) throw new LimitError(text);
      if (ClaudeAuthError.matches(text)) throw new ClaudeAuthError(text);
      throw new ProcError(text, exit.code, exit.stderr);
    }
    return {
      result: String(final.result ?? ""),
      costUsd: Number(final.total_cost_usd ?? 0),
      durationMs: Number(final.duration_ms ?? 0),
      sessionId: typeof final.session_id === "string" ? final.session_id : null,
      numTurns: Number(final.num_turns ?? 0),
      usage: ClaudeStreamReader.usageOf(final.usage),
      model: this.model,
    };
  }

  private handle(event: Json): void {
    switch (event.type) {
      case "stream_event":
        if (event.event && typeof event.event === "object") this.handleStreamEvent(event.event as Json);
        return;
      case "assistant":
        this.handleAssistant(event.message as { content?: unknown; model?: string } | undefined);
        return;
      case "user":
        this.handleToolResults((event.message as { content?: unknown } | undefined)?.content);
        return;
      case "rate_limit_event":
        this.listeners.onRateLimit?.(event.rate_limit_info);
        return;
      case "result":
        this.final = event;
    }
  }

  /** Часткові події (`--include-partial-messages`) рухають живий знімок. */
  private handleStreamEvent(event: Json): void {
    this.progress.touch();

    if (event.type === "message_start") {
      const message = (event.message ?? {}) as Json;
      if (typeof message.model === "string") {
        this.model = message.model;
        this.progress.resolveModel(message.model);
      }
      const usage = ClaudeStreamReader.usageOf(message.usage);
      this.progress.commitUsage({ input: usage.input, cacheWrite: usage.cacheWrite, cacheRead: usage.cacheRead });
      this.progress.startTurn();
      return;
    }

    if (event.type === "content_block_start") {
      const block = (event.content_block ?? {}) as ContentBlock;
      if (block.type === "thinking") this.progress.enter("thinking");
      else if (block.type === "tool_use") this.progress.useTool(typeof block.name === "string" ? block.name : null);
      else this.progress.enter("writing");
      return;
    }

    if (event.type === "content_block_delta") {
      const delta = (event.delta ?? {}) as Json;
      if (delta.type === "thinking_delta") this.progress.raiseThinkingTo(Number(delta.estimated_tokens ?? 0) || 0);
      else if (delta.type === "text_delta") this.progress.streamText(typeof delta.text === "string" ? delta.text : "");
      return;
    }

    if (event.type === "message_delta") {
      const usage = (event.usage ?? {}) as Json;
      const details = (usage.output_tokens_details ?? {}) as Json;
      this.progress.commitUsage({
        output: Number(usage.output_tokens ?? 0) || 0,
        thinking: Number(details.thinking_tokens ?? 0) || 0,
      });
    }
  }

  private handleAssistant(message: { content?: unknown; model?: string } | undefined): void {
    if (message?.model) this.model = message.model;

    const text = ClaudeStreamReader.textOf(message?.content);
    if (text) this.listeners.onText?.(text);

    for (const block of ClaudeStreamReader.blocksOf(message?.content)) {
      if (block.type !== "tool_use" || !block.name) continue;
      if (block.id) this.pendingTools.set(block.id, { name: block.name, input: block.input });
      this.listeners.onTool?.(block.name, block.input);
    }
  }

  /** Результати інструментів CLI повертає моделі репліками «користувача». */
  private handleToolResults(content: unknown): void {
    for (const block of ClaudeStreamReader.blocksOf(content)) {
      if (block.type !== "tool_result" || !block.tool_use_id) continue;
      const call = this.pendingTools.get(block.tool_use_id);
      if (!call) continue;
      this.pendingTools.delete(block.tool_use_id);
      this.listeners.onToolResult?.(call.name, call.input, {
        ok: block.is_error !== true,
        text: ClaudeStreamReader.toolResultText(block.content).slice(0, TOOL_OUTCOME_MAX_CHARS),
      });
    }
  }

  private static blocksOf(content: unknown): ContentBlock[] {
    if (!Array.isArray(content)) return [];
    return content.filter((block): block is ContentBlock => typeof block === "object" && block !== null);
  }

  private static textOf(content: unknown): string {
    return ClaudeStreamReader.blocksOf(content)
      .filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join("");
  }

  private static usageOf(raw: unknown): ModelUsage {
    const usage = (raw ?? {}) as Json;
    const n = (key: string) => Number(usage[key] ?? 0) || 0;
    return {
      input: n("input_tokens"),
      output: n("output_tokens"),
      cacheWrite: n("cache_creation_input_tokens"),
      cacheRead: n("cache_read_input_tokens"),
    };
  }

  /** У різних режимах текст помилки лежить у різних полях. */
  private static errorTextOf(event: Json): string {
    const errors = event.errors;
    if (Array.isArray(errors) && errors.length) return errors.map(String).join("; ");
    return String(event.result ?? "claude повернув помилку");
  }
}
