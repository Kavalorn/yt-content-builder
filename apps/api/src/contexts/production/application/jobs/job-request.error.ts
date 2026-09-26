/** Запит до задачі відхилено — з HTTP-кодом; маршрут віддає текст як є. */
export class JobRequestError extends Error {
  override name = "JobRequestError";

  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
