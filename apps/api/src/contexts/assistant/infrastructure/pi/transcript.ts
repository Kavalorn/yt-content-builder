import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Profile } from "@ycb/contracts";
import { REPO_ROOT } from "../../../../platform/config";

/**
 * Стрічка розмови з чужою моделлю — на диск, у форматі Claude Code.
 *
 * Не заради сумісності з Anthropic, а заради власного переглядача: він уже
 * вміє читати цей JSONL потоково, обрізати товсті відповіді інструментів і
 * гортати в минуле. Писати другий формат означало б писати другий переглядач.
 *
 * Пишеться один раз, наприкінці виклику (і тоді, коли він обірвався). Claude
 * Code веде стрічку по ходу, бо це його власний процес; нам вести її по ходу
 * нема чого — під час виклику видно живий знімок, а стрічку відкривають потім.
 */

export const PI_SESSIONS = path.join(REPO_ROOT, "logs", "pi-sessions");

type Block = Record<string, unknown>;

/** Блоки pi — у блоки Claude: ті самі речі, інші імена полів. */
function blocksOf(content: unknown): Block[] {
  if (typeof content === "string") return [{ type: "text", text: content }];
  if (!Array.isArray(content)) return [];

  const out: Block[] = [];
  for (const raw of content) {
    if (!raw || typeof raw !== "object") continue;
    const block = raw as Record<string, unknown>;
    switch (block.type) {
      case "text":
        out.push({ type: "text", text: String(block.text ?? "") });
        break;
      case "thinking":
        out.push({ type: "thinking", thinking: String(block.thinking ?? "") });
        break;
      case "toolCall":
        out.push({ type: "tool_use", name: String(block.name ?? "tool"), input: block.arguments });
        break;
      case "image":
        out.push({ type: "text", text: "〔картинка〕" });
        break;
      default:
        break;
    }
  }
  return out;
}

type PiMessage = {
  role: string;
  content?: unknown;
  model?: string;
  toolName?: string;
  timestamp?: number;
  usage?: { input: number; output: number; cacheRead: number; cacheWrite: number };
};

export async function writeTranscript(
  sessionId: string,
  profile: Profile,
  messages: readonly unknown[],
): Promise<void> {
  const lines: string[] = [];

  for (const raw of messages as PiMessage[]) {
    const ts = new Date(raw.timestamp ?? Date.now()).toISOString();

    if (raw.role === "assistant") {
      lines.push(
        JSON.stringify({
          type: "assistant",
          timestamp: ts,
          message: {
            role: "assistant",
            model: raw.model ?? `${profile.provider}/${profile.model}`,
            content: blocksOf(raw.content),
            usage: {
              input_tokens: raw.usage?.input ?? 0,
              output_tokens: raw.usage?.output ?? 0,
              cache_creation_input_tokens: raw.usage?.cacheWrite ?? 0,
              cache_read_input_tokens: raw.usage?.cacheRead ?? 0,
            },
          },
        }),
      );
      continue;
    }

    if (raw.role === "toolResult") {
      // Відповідь інструмента Claude кладе в репліку користувача — переглядач
      // саме там її й шукає.
      lines.push(
        JSON.stringify({
          type: "user",
          timestamp: ts,
          message: {
            role: "user",
            content: [{ type: "tool_result", content: blocksOf(raw.content) }],
          },
        }),
      );
      continue;
    }

    if (raw.role === "user") {
      lines.push(
        JSON.stringify({
          type: "user",
          timestamp: ts,
          message: { role: "user", content: blocksOf(raw.content) },
        }),
      );
    }
  }

  await mkdir(PI_SESSIONS, { recursive: true });
  await writeFile(path.join(PI_SESSIONS, `${sessionId}.jsonl`), `${lines.join("\n")}\n`, "utf8");
}
