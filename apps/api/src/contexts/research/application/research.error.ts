/** Відмова з кодом для HTTP: інтерфейс показує саме цей текст. */
export class ResearchError extends Error {
  override name = "ResearchError";

  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
