import type { Profile } from "@ycb/contracts";
import { retryPolicy } from "../../../../platform/config";
import {
  OUTCOME_CHARS,
  type CallSpec,
  type LiveSnapshot,
  type ModelEngine,
  type ModelResult,
  type ModelUsage,
} from "../../domain/ports/model-engine.port";
import { estimateTokens } from "../../domain/live-call";
import { isLimit, LimitError } from "../../domain/limit";
import { apiKey, keyHint } from "../providers/keys";
import { pi, type Pi } from "./runtime";
import { retrying, type RetryPolicy } from "./retry";
import { toolsFor } from "./tools";
import { writeTranscript } from "./transcript";

/**
 * Виклик чужої моделі через pi.
 *
 * Усе, що нижче, існує заради однієї обіцянки: крок конвеєра не повинен знати,
 * ким саме він виконаний. Тому звідси виходить рівно той самий `ModelResult`,
 * що й з CLI, а події агента перекладаються в наш живий знімок — той, що вже
 * вміє показувати вкладка задачі.
 *
 * Чого тут навмисно немає: продовження розмови між викликами. На відео
 * припадає кілька самодостатніх звернень, і стрічка потрібна не для контексту,
 * а щоб її можна було потім прочитати; саме тому `sessionId` — наш, а історія
 * лягає на диск у `logs/pi-sessions`.
 */

/**
 * Скільки ходів дозволено одному викликові.
 *
 * У pi бюджету немає: агент крутиться, поки модель кличе інструменти. На кроці
 * сцен сотня ходів — це законно, а от зациклена модель здатна крутитись вічно,
 * тим паче безкоштовна. Межа велика, але кінцева.
 */
const MAX_TURNS = 300;

/** Текст результату інструмента pi: рядок або список частин `{type: "text"}`. */
export function resultText(result: unknown): string {
  if (typeof result === "string") return result;
  const content = (result as { content?: unknown } | null)?.content;
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => (part && typeof part === "object" && (part as { type?: unknown }).type === "text" ? String((part as { text?: unknown }).text ?? "") : ""))
    .join("\n")
    .trim();
}

const EMPTY = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, thinking: 0 };

/** Частота живих оновлень: смисл у тому, щоб бачити рух, а не кожну дельту. */
const LIVE_INTERVAL_MS = 500;

export class PiEngine implements ModelEngine {
  readonly id = "pi" as const;

  /**
   * Звідки взяти pi.
   *
   * У роботі — той самий завантажений раз на процес; у тестах — підставний
   * провайдер зі сценарієм відповідей. Інакше перевірити переклад подій у живий
   * знімок можна було б тільки за гроші й із мережею.
   */
  constructor(
    private readonly load: () => Promise<Pi> = pi,
    /** Скільки терпіти чужі заминки. У тестах — секунди замість хвилин. */
    private readonly policy: () => RetryPolicy = retryPolicy,
  ) {}

  async run(profile: Profile, spec: CallSpec): Promise<ModelResult> {
    const { ai, core, models } = await this.load();

    const model = models.getModel(profile.provider, profile.model);
    if (!model) {
      throw new Error(
        `модель ${profile.model} невідома провайдеру ${profile.provider} — оберіть іншу в панелі`,
      );
    }

    const key = apiKey(profile.provider);
    if (!key) throw new Error(`немає ключа ${profile.provider}: ${keyHint(profile.provider)}`);

    const tools = await toolsFor({ ai, core, models }, spec.tools, spec.cwd, spec.web ?? false);

    const live: LiveSnapshot = {
      model: profile.model,
      phase: "starting",
      tool: null,
      turns: 0,
      movedAt: Date.now(),
      usage: { ...EMPTY },
    };
    /*
     * Підтверджене провайдером — окремо від оцінки на льоту.
     *
     * Інакше вони склались би: спершу ми нарахували б репліку по дельтах, а
     * потім додали б до тієї ж суми справжнє число з `message_end`.
     */
    const committed = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
    let guessed = 0;

    let liveAt = 0;
    const pushLive = (force = false) => {
      if (!spec.onLive) return;
      const now = Date.now();
      if (!force && now - liveAt < LIVE_INTERVAL_MS) return;
      liveAt = now;
      spec.onLive({ ...live, usage: { ...live.usage } });
    };

    // Один вимикач на обидві половини виклику: агента й паузу перед новою спробою.
    const stopper = new AbortController();

    const agent = new core.Agent({
      initialState: {
        systemPrompt: spec.appendSystemPrompt ?? "",
        model,
        thinkingLevel: ai.clampThinkingLevel(
          model,
          (spec.thinking === false ? "off" : (profile.effort ?? "off")) as never,
        ),
        tools: tools as never[],
      },
      // Чужий провайдер відмовляє частіше, ніж ламається: заминку перечікуємо,
      // вичерпану квоту — ні. Розрізняє їх класифікатор pi.
      streamFn: retrying({ ai, core, models }, this.policy(), stopper.signal, spec.onRetry),
      // Ключ віддається на кожен виклик і більше нікуди не потрапляє.
      getApiKey: () => key,
      sessionId: spec.sessionId,
      finishTurn: () => (live.turns >= MAX_TURNS ? { action: "end" as const } : undefined),
    });

    // Аргументи викликів, що ще йдуть: подія кінця каже лише номер виклику.
    const calls = new Map<string, unknown>();

    agent.subscribe((event) => {
      // Будь-яка подія від агента — доказ, що там усередині щось відбувається.
      live.movedAt = Date.now();

      if (event.type === "turn_start") {
        live.turns += 1;
        live.phase = "starting";
        live.tool = null;
        pushLive(true);
        return;
      }

      if (event.type === "tool_execution_start") {
        live.phase = "tool";
        live.tool = event.toolName;
        calls.set(event.toolCallId, event.args);
        spec.onTool?.(event.toolName, event.args);
        pushLive(true);
        return;
      }

      if (event.type === "tool_execution_end") {
        const args = calls.get(event.toolCallId);
        calls.delete(event.toolCallId);
        spec.onToolResult?.(event.toolName, args, {
          ok: !event.isError,
          text: resultText(event.result).slice(0, OUTCOME_CHARS),
        });
        return;
      }

      if (event.type === "message_update") {
        const inner = event.assistantMessageEvent;
        if (inner.type === "thinking_start") {
          live.phase = "thinking";
          pushLive(true);
        } else if (inner.type === "thinking_delta") {
          live.phase = "thinking";
          // Токенів міркування провайдери окремо не звітують, тож тут оцінка за
          // обсягом тексту — рівно як це робить CLI своїм `estimated_tokens`.
          live.usage.thinking += estimateTokens(inner.delta);
          pushLive();
        } else if (inner.type === "text_start" || inner.type === "text_delta") {
          live.phase = "writing";
          if (inner.type === "text_delta") {
            guessed += estimateTokens(inner.delta);
            live.usage.output = committed.output + guessed;
          }
          pushLive();
        } else if (inner.type === "text_end") {
          // Репліку віддаємо цілою: у журнал задачі йде сказане, а не дельти.
          if (inner.content.trim()) spec.onText?.(inner.content);
        }
        return;
      }

      if (event.type === "message_end" && event.message.role === "assistant") {
        const usage = event.message.usage;
        committed.input += usage.input;
        committed.output += usage.output;
        committed.cacheRead += usage.cacheRead;
        committed.cacheWrite += usage.cacheWrite;
        // Репліка дописана: оцінка більше не потрібна, є справжнє число.
        guessed = 0;
        Object.assign(live.usage, committed);
        live.model = event.message.model ?? live.model;
        pushLive(true);
      }
    });

    /*
     * Скасування кроку й межа часу зводяться до одного: зупинити все.
     *
     * «Все» — це і агент, і пауза між спробами. Інакше після межі часу
     * недоспаний ретрай прокинувся б і зробив ще один запит до провайдера — уже
     * нікому не потрібний, зате оплачений.
     */
    const started = Date.now();
    const stop = () => {
      stopper.abort();
      agent.abort();
    };
    spec.signal?.addEventListener("abort", stop, { once: true });
    const timer = spec.timeoutMs ? setTimeout(stop, spec.timeoutMs) : null;

    try {
      await agent.prompt(spec.prompt);

      if (spec.signal?.aborted) throw new Error("виклик скасовано");

      const failure = agent.state.errorMessage;
      if (failure) {
        if (isLimit(failure)) throw new LimitError(failure);
        throw new Error(failure);
      }

      const messages = agent.state.messages;
      const usage: ModelUsage = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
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
        // Ціну рахує сам провайдер, але не кожен: там, де її не порахували,
        // беремо ту саму формулу pi за каталогом. Нуль у книзі витрат гірший
        // за приблизне число — він читається як «безкоштовно».
        cost += message.usage.cost.total || ai.calculateCost(model, message.usage).total;
        const said = message.content
          .filter((block): block is { type: "text"; text: string } => block.type === "text")
          .map((block) => block.text)
          .join("");
        // Відповідь — остання репліка, у якій модель сказала щось словами.
        if (said.trim()) text = said;
      }

      if (spec.sessionId) await writeTranscript(spec.sessionId, profile, messages);

      return {
        result: text,
        costUsd: cost,
        durationMs: Date.now() - started,
        sessionId: spec.sessionId ?? null,
        numTurns: turns,
        usage,
        model: live.model,
      };
    } finally {
      if (timer) clearTimeout(timer);
      spec.signal?.removeEventListener("abort", stop);
    }
  }
}
