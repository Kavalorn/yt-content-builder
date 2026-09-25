import { EMPTY_USAGE, type ModelUsage } from "../../domain/progress/model-progress";
import type { Pi } from "./pi.runtime";

type AgentMessage = import("@earendil-works/pi-agent-core").AgentMessage;
type PiModelRef = Parameters<Pi["ai"]["calculateCost"]>[0];

/** Підсумок розмови агента: відповідь, токени, вартість і кількість ходів. */
export class PiConversationSummary {
  private constructor(
    readonly text: string,
    readonly usage: ModelUsage,
    readonly costUsd: number,
    readonly turns: number,
  ) {}

  static of(pi: Pi, model: PiModelRef, messages: readonly AgentMessage[]): PiConversationSummary {
    const usage = { ...EMPTY_USAGE };
    let cost = 0;
    let turns = 0;
    let text = "";

    for (const message of messages) {
      if (message.role !== "assistant") continue;
      turns += 1;
      usage.input += message.usage.input;
      usage.output += message.usage.output;
      usage.cacheRead += message.usage.cacheRead;
      usage.cacheWrite += message.usage.cacheWrite;
      // Нуль у книзі витрат читається як «безкоштовно», тож де провайдер не порахував — рахуємо за каталогом.
      cost += message.usage.cost.total || pi.ai.calculateCost(model, message.usage).total;

      const said = message.content
        .filter((block): block is { type: "text"; text: string } => block.type === "text")
        .map((block) => block.text)
        .join("");
      // Відповідь — остання репліка, у якій модель сказала щось словами.
      if (said.trim()) text = said;
    }

    return new PiConversationSummary(text, usage, cost, turns);
  }
}
