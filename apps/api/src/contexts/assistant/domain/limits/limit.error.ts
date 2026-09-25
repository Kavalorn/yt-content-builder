const LIMIT_MARKERS = [
  "session limit",
  "usage limit",
  "rate limit",
  "rate-limited",
  "quota",
  "resets ",
  "too many requests",
  "429",
];

/**
 * Вичерпаний ліміт моделі. Такий крок не лагодять, а перечікують,
 * тому він не витрачає спроб на виправлення.
 */
export class LimitError extends Error {
  override name = "LimitError";

  static matches(text: string): boolean {
    const lower = text.toLowerCase();
    return LIMIT_MARKERS.some((marker) => lower.includes(marker));
  }
}
