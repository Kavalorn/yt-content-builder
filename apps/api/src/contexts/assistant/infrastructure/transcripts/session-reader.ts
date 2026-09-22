import { readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT } from "../../../../platform/config";
import { exists, fileSize, openStream } from "../../../../platform/files";

/**
 * Читання стрічок Claude Code з диска.
 *
 * Claude Code кладе розмову в `~/.claude/projects/<slug-від-cwd>/<uuid>.jsonl`,
 * де slug — шлях із заміною `:`, `\` і `.` на дефіс (`F:\projects\my-video` стає
 * `f--projects-my-video`). Відтворювати це правило ми не станемо: воно ніде не
 * зафіксоване і може змінитись. Шукаємо файл перебором каталогів і запам'ятовуємо
 * знайдене — каталогів десяток, а не тисяча.
 *
 * Про розміри. Найбільша стрічка на цій машині — 71 МБ, типова 200–600 КБ.
 * Тому файл ніколи не читається цілком у пам'ять під розбір: рядки йдуть потоком,
 * а назовні віддається хвіст. Інакше перший же клік по великій сесії вішає вкладку.
 */

const PROJECTS_DIR = path.join(os.homedir(), ".claude", "projects");

/**
 * Стрічки чужих моделей пише сам сервер — і пише їх у тому самому форматі,
 * тому далі по файлу різниці між ними немає жодної.
 */
const PI_SESSIONS = path.join(REPO_ROOT, "logs", "pi-sessions");

/** Обрізка тіла інструмента: у перегляді потрібен слід, а не весь вміст файлу. */
const BLOCK_LIMIT = 4000;

const located = new Map<string, string>();

export async function locateSession(sessionId: string): Promise<string | null> {
  const cached = located.get(sessionId);
  if (cached && (await exists(cached))) return cached;

  const own = path.join(PI_SESSIONS, `${sessionId}.jsonl`);
  if (await exists(own)) {
    located.set(sessionId, own);
    return own;
  }

  let dirs: string[];
  try {
    dirs = (await readdir(PROJECTS_DIR, { withFileTypes: true }))
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
  } catch {
    return null;
  }

  for (const dir of dirs) {
    const candidate = path.join(PROJECTS_DIR, dir, `${sessionId}.jsonl`);
    if (await exists(candidate)) {
      located.set(sessionId, candidate);
      return candidate;
    }
  }
  return null;
}

export type SessionTool = {
  name: string;
  /** Короткий слід виклику: шлях, запит, команда — те, що видно в один рядок. */
  brief: string;
};

export type SessionEntry = {
  i: number;
  role: "user" | "assistant" | "system";
  ts: number | null;
  text: string;
  tools: SessionTool[];
  /** Скільки токенів коштував саме цей хід. */
  usage: { input: number; output: number; cacheWrite: number; cacheRead: number } | null;
  model: string | null;
};

export type SessionPage = {
  sessionId: string;
  file: string;
  bytes: number;
  total: number;
  /** Індекс найранішого віддaного запису — з ним гортають далі в минуле. */
  from: number;
  entries: SessionEntry[];
};

const clip = (s: string) =>
  s.length > BLOCK_LIMIT ? `${s.slice(0, BLOCK_LIMIT)}\n… обрізано (${s.length} символів)` : s;

/** Аргумент інструмента в один рядок. Порядок полів — від найінформативнішого. */
function briefOf(input: unknown): string {
  if (typeof input === "string") return clipLine(input);
  if (!input || typeof input !== "object") return "";
  const o = input as Record<string, unknown>;
  for (const key of ["file_path", "path", "pattern", "command", "url", "query", "prompt"]) {
    const value = o[key];
    if (typeof value === "string" && value) return clipLine(value);
  }
  return clipLine(JSON.stringify(o));
}

const clipLine = (s: string) => {
  const line = s.replace(/\s+/g, " ").trim();
  return line.length > 160 ? `${line.slice(0, 160)}…` : line;
};

function contentToEntry(content: unknown): { text: string; tools: SessionTool[] } {
  if (typeof content === "string") return { text: clip(content), tools: [] };
  if (!Array.isArray(content)) return { text: "", tools: [] };

  const texts: string[] = [];
  const tools: SessionTool[] = [];

  for (const raw of content) {
    if (!raw || typeof raw !== "object") continue;
    const block = raw as Record<string, unknown>;

    switch (block.type) {
      case "text":
        if (typeof block.text === "string") texts.push(block.text);
        break;
      case "thinking":
        if (typeof block.thinking === "string") texts.push(`〔міркування〕 ${block.thinking}`);
        break;
      case "tool_use":
        tools.push({ name: String(block.name ?? "tool"), brief: briefOf(block.input) });
        break;
      case "tool_result": {
        const inner = block.content;
        const text =
          typeof inner === "string"
            ? inner
            : Array.isArray(inner)
              ? inner
                  .map((x) =>
                    x && typeof x === "object" && (x as { type?: string }).type === "text"
                      ? String((x as { text?: string }).text ?? "")
                      : "",
                  )
                  .join("")
              : "";
        // Відповідь інструмента — найтовща частина стрічки; у переглядача вона
        // потрібна лише як підтвердження, що саме повернулось.
        if (text) texts.push(`〔результат〕 ${text}`);
        break;
      }
      default:
        break;
    }
  }

  return { text: clip(texts.join("\n\n")), tools };
}

/**
 * Хвіст стрічки. `before` — індекс, лівіше якого гортаємо в минуле;
 * без нього віддається найсвіжіше.
 */
export async function readSession(
  sessionId: string,
  opts: { before?: number; limit?: number } = {},
): Promise<SessionPage | null> {
  const file = await locateSession(sessionId);
  if (!file) return null;

  const limit = Math.min(Math.max(opts.limit ?? 400, 1), 1000);
  const stream = openStream(file);
  const decoder = new TextDecoder();

  const kept: SessionEntry[] = [];
  let index = 0;
  let buffer = "";

  const take = (line: string) => {
    if (!line.startsWith("{")) return;

    let raw: Record<string, unknown>;
    try {
      raw = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = raw.type;
    if (type !== "user" && type !== "assistant" && type !== "system") return;

    const message = (raw.message ?? {}) as Record<string, unknown>;
    const { text, tools } = contentToEntry(message.content ?? raw.content);
    if (!text && tools.length === 0) return;

    const i = index++;
    if (opts.before !== undefined && i >= opts.before) return;

    const u = (message.usage ?? {}) as Record<string, unknown>;
    const num = (key: string) => Number(u[key] ?? 0) || 0;

    kept.push({
      i,
      role: type as SessionEntry["role"],
      ts: raw.timestamp ? Date.parse(String(raw.timestamp)) || null : null,
      text,
      tools,
      usage: message.usage
        ? {
            input: num("input_tokens"),
            output: num("output_tokens"),
            cacheWrite: num("cache_creation_input_tokens"),
            cacheRead: num("cache_read_input_tokens"),
          }
        : null,
      model: typeof message.model === "string" ? message.model : null,
    });

    // Вікно їде разом із читанням: у пам'яті ніколи не більше `limit` записів,
    // скільки б не важив файл.
    if (kept.length > limit) kept.shift();
  };

  const reader = stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      take(buffer.slice(0, nl).trim());
      buffer = buffer.slice(nl + 1);
    }
  }
  if (buffer.trim()) take(buffer.trim());

  return {
    sessionId,
    file,
    bytes: fileSize(file),
    total: index,
    from: kept[0]?.i ?? 0,
    entries: kept,
  };
}
