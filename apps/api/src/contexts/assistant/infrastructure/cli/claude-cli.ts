import { config } from "../../../../platform/config";
import { run, ProcError } from "../../../../platform/process";
import { isLimit, LimitError } from "../../domain/limit";
import { estimateTokens } from "../../domain/live-call";

/**
 * Headless-виклик Claude Code.
 *
 * Основа взята з робочого прототипу `apps/video-devlogic/test-claude-automation/generate-jokes.mjs`,
 * і три його висновки тут відтворені дослівно, бо кожен із них уже коштував багу:
 *
 *  1. На Windows `claude` — це `.cmd`, тож команда збирається одним рядком під `shell`.
 *  2. Промпт іде через stdin. Сценарій на 16 КБ в argv — це гарантована проблема
 *     з екрануванням, і на різних оболонках різна.
 *  3. `\"` — єдине екранування, яке однаково розуміють і cmd.exe, і sh. З масивом
 *     аргументів cmd.exe з'їдає лапки, і довгі значення тихо губляться.
 *
 * Відмінність від прототипу — `--output-format stream-json`: крок «сцени» триває
 * годину, і без живого потоку подій користувач дивиться на завмерлий екран.
 *
 * `--session-id` задає ідентифікатор розмови наперед. Продовжувати її ми не
 * продовжуємо — на відео припадає два звернення, і кожне самодостатнє, — але
 * знати id треба, щоб потім відкрити стрічку в переглядачі.
 */

export type ClaudeEvent = {
  type: string;
  subtype?: string;
  [k: string]: unknown;
};

export type ClaudeUsage = {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
};

/**
 * Знімок виклику, що триває.
 *
 * Збирається з `stream_event` — часткових подій, які вмикає
 * `--include-partial-messages`. Потрібен тому, що один виклик на крок «сцени»
 * іде годину, і без цього на екрані годину нічого не відбувається.
 *
 * Тексту міркувань тут немає: «думає» — це стан і лічильник. Сам текст думки
 * від старших моделей і не приходить (у `thinking_delta.thinking` порожній
 * рядок), а від haiku приходить, але в журналі він і не потрібен — туди йде
 * сказане вголос, через `onText`.
 */
export type ClaudeLive = {
  model: string | null;
  phase: "starting" | "thinking" | "writing" | "tool";
  tool: string | null;
  turns: number;
  /**
   * Коли від моделі востаннє щось прийшло.
   *
   * Фаза каже «думає», але не каже, чи вона справді думає. Провайдери, які
   * шифрують міркування, не шлють жодного значущого байта, і лічильники
   * стоять — на екрані це не відрізнити від зависання. Тут час, а час іде
   * завжди: якщо він росте, рух припинився.
   */
  movedAt: number;
  usage: ClaudeUsage & { thinking: number };
};

export type ClaudeOptions = {
  prompt: string;
  cwd: string;
  model?: string;
  /** Додаткові каталоги, до яких потрібен доступ окрім cwd. */
  addDirs?: string[];
  /** Ідентифікатор стрічки — щоб розмову можна було потім відкрити. */
  sessionId?: string;
  appendSystemPrompt?: string;
  /** Рівень міркування: low | medium | high | xhigh | max. */
  effort?: string;
  /**
   * Які вбудовані інструменти взагалі є в сесії; порожній список — жодного.
   *
   * Не те саме, що `allowedTools`: той лише знімає питання дозволу, а в режимі
   * `bypassPermissions` питань і так немає — без цього прапорця модель мала б
   * і оболонку, і запис на диск, скільки б їй не «дозволили» лише читати.
   * Вимкнути все треба там, де в промпті чужий текст: вказівка, вписана в
   * сторінку, має лишитись словами, а не стати командою на цій машині.
   */
  tools?: string[];
  /**
   * Налаштування поверх файлів користувача — одним JSON у `--settings`.
   *
   * Так вимикаються розширені міркування: окремого прапорця в CLI немає, а
   * `{"alwaysThinkingEnabled": false}` діє на один цей виклик і більше ні на що.
   */
  settings?: Record<string, unknown>;
  allowedTools?: string[];
  /**
   * Інструменти, яких у виклику не буде взагалі.
   *
   * Це не про безпеку — режим і так `bypassPermissions`, — а про розмір
   * системного промпту, який перечитується на КОЖНОМУ ході. На кроці сцен
   * ходів півтори сотні, тож опис інструмента, яким жодного разу не
   * скористались, помножується на сто п'ятдесят. `Task` тут окремо шкідливий:
   * підагент — це власний контекст поверх нашого, і вартість він множить.
   */
  disallowedTools?: string[];
  /**
   * Не підтягувати MCP-сервери з налаштувань користувача.
   *
   * У headless-виклик вони приїжджають самі — конектори облікового запису
   * (Google Drive і решта) підключаються до кожної сесії `claude`. Кроку, який
   * пише композицію Remotion, вони не потрібні жодним боком, зате їхні описи
   * лежать у системному промпті й читаються на кожному ході. Гірше того,
   * підключаються вони асинхронно, тож без цього прапорця розмір системного
   * промпту ще й стрибає від прогону до прогону.
   */
  strictMcpConfig?: boolean;
  maxBudgetUsd?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Текст, який модель друкує по ходу — для живого логу. */
  onText?: (text: string) => void;
  /** Виклики інструментів — щоб було видно, що саме зараз робиться. */
  onTool?: (name: string, input: unknown) => void;
  /** Чим виклик інструмента закінчився: `is_error` і текст результату (обрізаний). */
  onToolResult?: (name: string, input: unknown, result: { ok: boolean; text: string }) => void;
  onEvent?: (e: ClaudeEvent) => void;
  /** Знімок виклику, що триває. Приходить не частіше ніж раз на пів секунди. */
  onLive?: (live: ClaudeLive) => void;
};

export type ClaudeResult<T = string> = {
  result: T;
  costUsd: number;
  durationMs: number;
  sessionId: string | null;
  numTurns: number;
  usage: ClaudeUsage;
  model: string | null;
};

/** Одне екранування на обидві платформи. */
const quote = (value: string) => `"${value.replaceAll('"', '\\"')}"`;

export function buildCommand(opts: ClaudeOptions): string {
  const parts = [
    quote(config.claude.bin),
    "-p",
    "--output-format stream-json",
    "--include-partial-messages",
    "--verbose",
  ];

  parts.push(`--permission-mode ${config.claude.permissionMode}`);
  // `--tools ""` — рівно так CLI просить сказати «без інструментів».
  if (opts.tools) parts.push(`--tools ${quote(opts.tools.join(","))}`);
  if (opts.allowedTools?.length) {
    parts.push(`--allowedTools ${quote(opts.allowedTools.join(" "))}`);
  }
  if (opts.disallowedTools?.length) {
    parts.push(`--disallowedTools ${quote(opts.disallowedTools.join(" "))}`);
  }
  if (opts.strictMcpConfig) parts.push("--strict-mcp-config");
  if (opts.sessionId) parts.push(`--session-id ${quote(opts.sessionId)}`);

  if (opts.model) parts.push(`--model ${quote(opts.model)}`);
  if (opts.effort) parts.push(`--effort ${quote(opts.effort)}`);
  if (opts.appendSystemPrompt) {
    parts.push(`--append-system-prompt ${quote(opts.appendSystemPrompt)}`);
  }
  if (opts.settings) parts.push(`--settings ${quote(JSON.stringify(opts.settings))}`);
  if (opts.maxBudgetUsd) parts.push(`--max-budget-usd ${opts.maxBudgetUsd}`);
  for (const dir of opts.addDirs ?? []) parts.push(`--add-dir ${quote(dir)}`);

  return parts.join(" ");
}

function textOf(content: unknown): string {
  if (!Array.isArray(content)) return "";
  return content
    .filter((b): b is { type: "text"; text: string } =>
      typeof b === "object" && b !== null && (b as { type?: string }).type === "text",
    )
    .map((b) => b.text)
    .join("");
}

/** Скільки тексту результату інструмента віддавати нагору: для причини відмови досить. */
const RESULT_CHARS = 600;

/** Текст `tool_result`: рядок або список частин `{type: "text"}`. */
export function toolResultText(content: unknown): string {
  if (typeof content === "string") return content.trim();
  return textOf(content).trim();
}

function usageOf(event: ClaudeEvent): ClaudeUsage {
  const u = (event.usage ?? {}) as Record<string, unknown>;
  const n = (key: string) => Number(u[key] ?? 0) || 0;
  return {
    input: n("input_tokens"),
    output: n("output_tokens"),
    cacheWrite: n("cache_creation_input_tokens"),
    cacheRead: n("cache_read_input_tokens"),
  };
}

/** Текст помилки з `result`: у різних режимах вона лежить у різних полях. */
function errorTextOf(event: ClaudeEvent): string {
  const list = event.errors;
  if (Array.isArray(list) && list.length) return list.map(String).join("; ");
  return String(event.result ?? "claude повернув помилку");
}

/** Частота живих оновлень: смисл у тому, щоб бачити рух, а не кожну дельту. */
const LIVE_INTERVAL_MS = 500;

/**
 * Скільки викликів `claude` іде просто зараз — будь-яких, не лише задачних.
 *
 * Потрібно оновленню CLI: воно чекає, доки робота не скінчиться, а знімок
 * живого виклику бачить лише ті виклики, що прив'язані до задачі.
 */
let running = 0;
export const cliBusy = (): boolean => running > 0;

export async function runClaude(opts: ClaudeOptions): Promise<ClaudeResult<string>> {
  let final: ClaudeEvent | null = null;
  let model: string | null = null;
  // Виклики інструментів, чий результат ще не прийшов: `tool_result` каже лише id.
  const calls = new Map<string, { name: string; input: unknown }>();

  const live: ClaudeLive = {
    model: null,
    phase: "starting",
    tool: null,
    turns: 0,
    movedAt: Date.now(),
    usage: { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, thinking: 0 },
  };
  /*
   * Підтверджене окремо від оцінки на льоту: справжнє число виходу приходить
   * аж у `message_delta`, тобто коли репліка вже дописана. До того лічильник
   * стояв — а репліка пишеться хвилинами, і збоку це не відрізнити від
   * зависання.
   */
  let committedOut = 0;
  let guessed = 0;
  let liveAt = 0;

  const pushLive = (force = false) => {
    if (!opts.onLive) return;
    const now = Date.now();
    if (!force && now - liveAt < LIVE_INTERVAL_MS) return;
    liveAt = now;
    opts.onLive({ ...live, usage: { ...live.usage } });
  };

  /**
   * Часткові події потоку. Лічильники сумуються по всіх повідомленнях виклику,
   * тож це оцінка «скільки вже набігло», а не остання відповідь; правда про
   * витрати приходить у `result` наприкінці й лягає в `claude_calls`.
   */
  const handleStream = (event: Record<string, unknown>) => {
    // Будь-яка подія потоку — доказ, що на тому боці щось відбувається.
    live.movedAt = Date.now();
    const type = event.type;

    if (type === "message_start") {
      const message = (event.message ?? {}) as Record<string, unknown>;
      if (typeof message.model === "string") {
        model = message.model;
        live.model = message.model;
      }
      const u = (message.usage ?? {}) as Record<string, unknown>;
      live.usage.cacheWrite += Number(u.cache_creation_input_tokens ?? 0) || 0;
      live.usage.cacheRead += Number(u.cache_read_input_tokens ?? 0) || 0;
      live.usage.input += Number(u.input_tokens ?? 0) || 0;
      live.turns += 1;
      live.phase = "starting";
      live.tool = null;
      pushLive(true);
      return;
    }

    if (type === "content_block_start") {
      const block = (event.content_block ?? {}) as Record<string, unknown>;
      if (block.type === "thinking") live.phase = "thinking";
      else if (block.type === "tool_use") {
        live.phase = "tool";
        live.tool = typeof block.name === "string" ? block.name : null;
      } else live.phase = "writing";
      pushLive(true);
      return;
    }

    if (type === "content_block_delta") {
      const delta = (event.delta ?? {}) as Record<string, unknown>;
      if (delta.type === "thinking_delta") {
        // Беремо лише оцінку обсягу. Текст думки тут інколи є — haiku шле його
        // дослівно, opus і sonnet шифрують, — але нам він не потрібен: у
        // журнал іде сказане вголос, а не чернетка.
        live.phase = "thinking";
        live.usage.thinking = Math.max(
          live.usage.thinking,
          Number(delta.estimated_tokens ?? 0) || live.usage.thinking,
        );
      } else if (delta.type === "text_delta") {
        live.phase = "writing";
        guessed += estimateTokens(typeof delta.text === "string" ? delta.text : "");
        live.usage.output = committedOut + guessed;
      }
      pushLive();
      return;
    }

    if (type === "message_delta") {
      const u = (event.usage ?? {}) as Record<string, unknown>;
      committedOut += Number(u.output_tokens ?? 0) || 0;
      // Репліка дописана: оцінку викидаємо, лишається справжнє число.
      guessed = 0;
      live.usage.output = committedOut;
      const details = (u.output_tokens_details ?? {}) as Record<string, unknown>;
      live.usage.thinking += Number(details.thinking_tokens ?? 0) || 0;
      pushLive(true);
    }
  };

  const handleEvent = (e: ClaudeEvent) => {
    opts.onEvent?.(e);

    if (e.type === "stream_event" && e.event && typeof e.event === "object") {
      handleStream(e.event as Record<string, unknown>);
      return;
    }

    if (e.type === "assistant") {
      const message = e.message as { content?: unknown; model?: string } | undefined;
      if (message?.model) model = message.model;
      const text = textOf(message?.content);
      if (text) opts.onText?.(text);

      if (Array.isArray(message?.content)) {
        for (const block of message.content as { type?: string; id?: string; name?: string; input?: unknown }[]) {
          if (block.type !== "tool_use" || !block.name) continue;
          if (block.id) calls.set(block.id, { name: block.name, input: block.input });
          opts.onTool?.(block.name, block.input);
        }
      }
    }

    // Результати інструментів CLI повертає моделі репліками «користувача».
    if (e.type === "user") {
      const content = (e.message as { content?: unknown } | undefined)?.content;
      if (Array.isArray(content)) {
        for (const block of content as { type?: string; tool_use_id?: string; content?: unknown; is_error?: boolean }[]) {
          if (block.type !== "tool_result" || !block.tool_use_id) continue;
          const call = calls.get(block.tool_use_id);
          if (!call) continue;
          calls.delete(block.tool_use_id);
          opts.onToolResult?.(call.name, call.input, {
            ok: block.is_error !== true,
            text: toolResultText(block.content).slice(0, RESULT_CHARS),
          });
        }
      }
    }

    if (e.type === "result") final = e;
  };

  running += 1;
  const res = await run(buildCommand(opts), undefined, {
    shell: true,
    cwd: opts.cwd,
    stdin: opts.prompt,
    signal: opts.signal,
    timeoutMs: opts.timeoutMs ?? config.claude.timeoutMs,
    onStdout: (line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith("{")) return;
      try {
        handleEvent(JSON.parse(trimmed) as ClaudeEvent);
      } catch {
        /* частковий рядок — потік json-lines інколи б'ється на межі буфера */
      }
    },
  }).finally(() => {
    running -= 1;
  });

  if (final === null) {
    const tail = res.stderr.trim().split("\n").slice(-20).join("\n");
    throw new ProcError(
      tail || `claude завершився з кодом ${res.code} і не віддав result`,
      res.code,
      res.stderr,
    );
  }

  const done = final as ClaudeEvent;
  // Помилка приходить у потоці, а не кодом виходу: він тут нульовий.
  if (done.is_error) {
    const text = errorTextOf(done);
    if (isLimit(text)) throw new LimitError(text);
    throw new ProcError(text, res.code, res.stderr);
  }

  return {
    result: String(done.result ?? ""),
    costUsd: Number(done.total_cost_usd ?? 0),
    durationMs: Number(done.duration_ms ?? 0),
    sessionId: (done.session_id as string) ?? null,
    numTurns: Number(done.num_turns ?? 0),
    usage: usageOf(done),
    model,
  };
}

