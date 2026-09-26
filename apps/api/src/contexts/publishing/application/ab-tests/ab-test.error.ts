/** Відмова з кодом — маршрут віддає її як є. */
export class AbTestError extends Error {
  override name = "AbTestError";

  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
