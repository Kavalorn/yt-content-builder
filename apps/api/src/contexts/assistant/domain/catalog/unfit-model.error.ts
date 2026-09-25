export class UnfitModelError extends Error {
  override name = "UnfitModelError";

  constructor(title: string, reason: string) {
    super(`${title} не годиться для цього виклику: ${reason}. Оберіть іншу модель у панелі.`);
  }
}
