/** Що домену треба знати про джерело й матеріал. */

export type Source = {
  title: string;
  /** Вид джерела: від нього залежить, чим міряти увагу, — сумою чи темпом (див. `accrues`). */
  kind: string;
  /** Типовий бал джерела. `null` — матеріалів ще замало, щоб казати «типовий». */
  median: number | null;
};

export type Story = {
  id: string;
  sourceId: string;
  title: string;
  url: string;
  discussion: string | null;
  author: string | null;
  publishedAt: number;
  /** Коли ми побачили це вперше — з цього рахується наше випередження. */
  firstSeen: number;
  seenAt: number;
  /** Бал уваги. `null` — джерело його не дає (Techmeme каже лише «вийшло»). */
  score: number | null;
  comments: number | null;
  prevScore: number | null;
  prevSeen: number | null;
  hidden: number;
};
