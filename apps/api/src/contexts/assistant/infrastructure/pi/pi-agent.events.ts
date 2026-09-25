import { TOOL_OUTCOME_MAX_CHARS, type CallSpec } from "../../domain/engine/model-engine";
import { ProgressTracker } from "../../domain/progress/progress-tracker";

type AgentEvent = import("@earendil-works/pi-agent-core").AgentEvent;

/** Події агента pi — у наш живий знімок і колбеки кроку. */
export class PiAgentEvents {
  /** Подія кінця інструмента каже лише номер виклику, тож аргументи чекають тут. */
  private readonly toolArgs = new Map<string, unknown>();

  constructor(
    private readonly progress: ProgressTracker,
    private readonly spec: CallSpec,
  ) {}

  static resultText(result: unknown): string {
    if (typeof result === "string") return result;
    const content = (result as { content?: unknown } | null)?.content;
    if (typeof content === "string") return content;
    if (!Array.isArray(content)) return "";
    return content
      .map((part) => {
        const block = part as { type?: unknown; text?: unknown } | null;
        return block && typeof block === "object" && block.type === "text" ? String(block.text ?? "") : "";
      })
      .join("\n")
      .trim();
  }

  readonly handle = (event: AgentEvent): void => {
    this.progress.touch();

    switch (event.type) {
      case "turn_start":
        this.progress.startTurn();
        return;
      case "tool_execution_start":
        this.toolArgs.set(event.toolCallId, event.args);
        this.spec.onTool?.(event.toolName, event.args);
        this.progress.useTool(event.toolName);
        return;
      case "tool_execution_end":
        this.finishTool(event.toolCallId, event.toolName, event.isError, event.result);
        return;
      case "message_update":
        this.streamMessage(event.assistantMessageEvent);
        return;
      case "message_end":
        if (event.message.role !== "assistant") return;
        this.progress.resolveModel(event.message.model);
        this.progress.commitUsage(event.message.usage);
    }
  };

  private finishTool(callId: string, name: string, isError: boolean, result: unknown): void {
    const args = this.toolArgs.get(callId);
    this.toolArgs.delete(callId);
    this.spec.onToolResult?.(name, args, {
      ok: !isError,
      text: PiAgentEvents.resultText(result).slice(0, TOOL_OUTCOME_MAX_CHARS),
    });
  }

  private streamMessage(inner: Extract<AgentEvent, { type: "message_update" }>["assistantMessageEvent"]): void {
    switch (inner.type) {
      case "thinking_start":
        this.progress.enter("thinking");
        return;
      // Токенів міркування провайдери окремо не звітують — оцінка за обсягом тексту.
      case "thinking_delta":
        this.progress.addThinking(ProgressTracker.estimateTokens(inner.delta));
        return;
      case "text_start":
        this.progress.enter("writing", false);
        return;
      case "text_delta":
        this.progress.streamText(inner.delta);
        return;
      // У журнал задачі йде сказане цілою реплікою, а не дельти.
      case "text_end":
        if (inner.content.trim()) this.spec.onText?.(inner.content);
    }
  }
}
