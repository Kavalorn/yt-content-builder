import type { Profile, ProviderId } from "@ycb/contracts";
import type { ModelProgress, ModelUsage } from "../progress/model-progress";

export type EngineId = "cli" | "pi";

export type ToolKit =
  /** Усе потрібне вже в промпті. */
  | "none"
  /** Подивитись на файли й кадри. */
  | "read-only"
  /** Читати, писати, правити, запускати. */
  | "coding";

export type ToolOutcome = { ok: boolean; text: string };

/** Скільки тексту результату інструмента передавати нагору: для причини відмови досить. */
export const TOOL_OUTCOME_MAX_CHARS = 600;

export type CallSpec = {
  prompt: string;
  cwd: string;
  tools: ToolKit;
  web?: boolean;
  /** `false` — без розширених міркувань, хоч би що каже глибина профілю. */
  thinking?: boolean;
  addDirs?: string[];
  /** Наш ідентифікатор стрічки — щоб її можна було потім відкрити в переглядачі. */
  sessionId?: string;
  appendSystemPrompt?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Сказане моделлю вголос — цілою реплікою, а не потоком дельт. */
  onText?: (text: string) => void;
  onTool?: (name: string, input: unknown) => void;
  /** Сам виклик інструмента ще не каже, що він вдався, — дивитись треба сюди. */
  onToolResult?: (name: string, input: unknown, result: ToolOutcome) => void;
  onProgress?: (progress: ModelProgress) => void;
  onRetry?: (attempt: number, maxRetries: number, delayMs: number, error: string) => void;
};

export type ModelResult = {
  result: string;
  costUsd: number;
  durationMs: number;
  sessionId: string | null;
  numTurns: number;
  usage: ModelUsage;
  /** Модель, яка насправді відповіла: псевдонім розгортається у версію. */
  model: string | null;
};

/**
 * Чим кличеться модель: Claude — власним CLI по підписці, решта — через pi.
 * Вище цього порту різниці між ними не видно.
 */
export abstract class ModelEngine {
  abstract readonly id: EngineId;

  abstract run(profile: Profile, spec: CallSpec): Promise<ModelResult>;

  static idFor(provider: ProviderId): EngineId {
    return provider === "anthropic" ? "cli" : "pi";
  }
}

export const MODEL_ENGINES = Symbol("MODEL_ENGINES");
