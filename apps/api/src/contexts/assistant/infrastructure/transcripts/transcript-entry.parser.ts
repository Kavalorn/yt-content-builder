import type { SessionEntry, SessionTool } from "@ycb/contracts";

type Json = Record<string, unknown>;

/** У перегляді потрібен слід виклику, а не весь вміст файлу. */
const BLOCK_MAX_CHARS = 4000;
const BRIEF_MAX_CHARS = 160;
/** Від найінформативнішого аргументу інструмента до найзагальнішого. */
const BRIEF_KEYS = ["file_path", "path", "pattern", "command", "url", "query", "prompt"];

/** Рядок JSONL стрічки Claude Code — у запис переглядача. */
export class TranscriptEntryParser {
  static parse(line: string, index: number): SessionEntry | null {
    if (!line.startsWith("{")) return null;
    let raw: Json;
    try {
      raw = JSON.parse(line) as Json;
    } catch {
      return null;
    }

    const role = raw.type;
    if (role !== "user" && role !== "assistant" && role !== "system") return null;

    const message = (raw.message ?? {}) as Json;
    const { text, tools } = TranscriptEntryParser.contentOf(message.content ?? raw.content);
    if (!text && tools.length === 0) return null;

    return {
      i: index,
      role,
      ts: raw.timestamp ? Date.parse(String(raw.timestamp)) || null : null,
      text,
      tools,
      usage: message.usage ? TranscriptEntryParser.usageOf(message.usage as Json) : null,
      model: typeof message.model === "string" ? message.model : null,
    };
  }

  private static contentOf(content: unknown): { text: string; tools: SessionTool[] } {
    if (typeof content === "string") return { text: TranscriptEntryParser.clip(content), tools: [] };
    if (!Array.isArray(content)) return { text: "", tools: [] };

    const texts: string[] = [];
    const tools: SessionTool[] = [];
    for (const raw of content) {
      if (!raw || typeof raw !== "object") continue;
      const block = raw as Json;
      switch (block.type) {
        case "text":
          if (typeof block.text === "string") texts.push(block.text);
          break;
        case "thinking":
          if (typeof block.thinking === "string") texts.push(`〔міркування〕 ${block.thinking}`);
          break;
        case "tool_use":
          tools.push({ name: String(block.name ?? "tool"), brief: TranscriptEntryParser.briefOf(block.input) });
          break;
        case "tool_result": {
          const result = TranscriptEntryParser.toolResultText(block.content);
          if (result) texts.push(`〔результат〕 ${result}`);
          break;
        }
      }
    }
    return { text: TranscriptEntryParser.clip(texts.join("\n\n")), tools };
  }

  private static toolResultText(content: unknown): string {
    if (typeof content === "string") return content;
    if (!Array.isArray(content)) return "";
    return content
      .map((part) => {
        const block = part as { type?: string; text?: string } | null;
        return block && typeof block === "object" && block.type === "text" ? String(block.text ?? "") : "";
      })
      .join("");
  }

  private static briefOf(input: unknown): string {
    if (typeof input === "string") return TranscriptEntryParser.oneLine(input);
    if (!input || typeof input !== "object") return "";
    const args = input as Json;
    const key = BRIEF_KEYS.find((k) => typeof args[k] === "string" && args[k]);
    return TranscriptEntryParser.oneLine(key ? (args[key] as string) : JSON.stringify(args));
  }

  private static usageOf(usage: Json): NonNullable<SessionEntry["usage"]> {
    const n = (key: string) => Number(usage[key] ?? 0) || 0;
    return {
      input: n("input_tokens"),
      output: n("output_tokens"),
      cacheWrite: n("cache_creation_input_tokens"),
      cacheRead: n("cache_read_input_tokens"),
    };
  }

  private static clip(text: string): string {
    return text.length > BLOCK_MAX_CHARS ? `${text.slice(0, BLOCK_MAX_CHARS)}\n… обрізано (${text.length} символів)` : text;
  }

  private static oneLine(text: string): string {
    const line = text.replace(/\s+/g, " ").trim();
    return line.length > BRIEF_MAX_CHARS ? `${line.slice(0, BRIEF_MAX_CHARS)}…` : line;
  }
}
