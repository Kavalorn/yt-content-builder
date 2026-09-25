import { Injectable } from "@nestjs/common";
import type { Profile } from "@ycb/contracts";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { TranscriptDirectories } from "../transcripts/transcript-directories";

type Block = Record<string, unknown>;

type PiMessage = {
  role: string;
  content?: unknown;
  model?: string;
  timestamp?: number;
  usage?: { input: number; output: number; cacheRead: number; cacheWrite: number };
};

/**
 * Стрічка розмови з чужою моделлю — на диск, у форматі Claude Code, щоб її
 * читав той самий переглядач. Пишеться один раз, наприкінці виклику.
 */
@Injectable()
export class PiTranscriptWriter {
  async write(sessionId: string, profile: Profile, messages: readonly unknown[]): Promise<void> {
    const lines = (messages as PiMessage[])
      .map((message) => PiTranscriptWriter.lineOf(message, profile))
      .filter((line): line is string => line !== null);

    await mkdir(TranscriptDirectories.PI, { recursive: true });
    await writeFile(path.join(TranscriptDirectories.PI, `${sessionId}.jsonl`), `${lines.join("\n")}\n`, "utf8");
  }

  private static lineOf(message: PiMessage, profile: Profile): string | null {
    const timestamp = new Date(message.timestamp ?? Date.now()).toISOString();

    switch (message.role) {
      case "assistant":
        return JSON.stringify({
          type: "assistant",
          timestamp,
          message: {
            role: "assistant",
            model: message.model ?? `${profile.provider}/${profile.model}`,
            content: PiTranscriptWriter.blocksOf(message.content),
            usage: {
              input_tokens: message.usage?.input ?? 0,
              output_tokens: message.usage?.output ?? 0,
              cache_creation_input_tokens: message.usage?.cacheWrite ?? 0,
              cache_read_input_tokens: message.usage?.cacheRead ?? 0,
            },
          },
        });
      // Відповідь інструмента Claude кладе в репліку користувача — там її й шукає переглядач.
      case "toolResult":
        return JSON.stringify({
          type: "user",
          timestamp,
          message: { role: "user", content: [{ type: "tool_result", content: PiTranscriptWriter.blocksOf(message.content) }] },
        });
      case "user":
        return JSON.stringify({
          type: "user",
          timestamp,
          message: { role: "user", content: PiTranscriptWriter.blocksOf(message.content) },
        });
      default:
        return null;
    }
  }

  /** Блоки pi — у блоки Claude: ті самі речі, інші імена полів. */
  private static blocksOf(content: unknown): Block[] {
    if (typeof content === "string") return [{ type: "text", text: content }];
    if (!Array.isArray(content)) return [];

    return content.flatMap((raw): Block[] => {
      if (!raw || typeof raw !== "object") return [];
      const block = raw as Block;
      switch (block.type) {
        case "text":
          return [{ type: "text", text: String(block.text ?? "") }];
        case "thinking":
          return [{ type: "thinking", thinking: String(block.thinking ?? "") }];
        case "toolCall":
          return [{ type: "tool_use", name: String(block.name ?? "tool"), input: block.arguments }];
        case "image":
          return [{ type: "text", text: "〔картинка〕" }];
        default:
          return [];
      }
    });
  }
}
