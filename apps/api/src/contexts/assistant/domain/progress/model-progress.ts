export type ModelUsage = {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
};

/** Знімок виклику, що триває. Тексту міркувань тут немає навмисно — лише стан і лічильники. */
export type ModelProgress = {
  model: string | null;
  phase: "starting" | "thinking" | "writing" | "tool";
  tool: string | null;
  turns: number;
  /**
   * Коли від моделі востаннє щось прийшло. Провайдери, що шифрують міркування,
   * не шлють жодного значущого байта, і лише цей час відрізняє роботу від зависання.
   */
  movedAt: number;
  usage: ModelUsage & { thinking: number };
};

export const EMPTY_USAGE: ModelUsage = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
