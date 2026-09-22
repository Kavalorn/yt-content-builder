/**
 * Скінчився ліміт, а не зламався код.
 *
 * Різниця не косметична. Помилку композиції має сенс віддати моделі на
 * лагодження, а впертий у ліміт виклик не полагодить ніхто: до вказаної години
 * кожна наступна спроба поверне те саме, тільки згорить решта прогону. Тому це
 * окремий тип — крок його впізнає й не витрачає на нього спроби.
 *
 * Ліміт буває двох різних природ, і обидві сюди підходять: у підписки Claude
 * він добовий і відпускає о відомій годині, у безкоштовних моделей OpenRouter —
 * хвилинний або добовий за кількістю запитів. Поведінка в обох випадках та
 * сама: зачекати, а не переписувати.
 */

export class LimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LimitError";
  }
}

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

export const isLimit = (text: string): boolean => {
  const lower = text.toLowerCase();
  return LIMIT_MARKERS.some((marker) => lower.includes(marker));
};
