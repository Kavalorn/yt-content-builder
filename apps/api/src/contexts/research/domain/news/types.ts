/**
 * Що домену треба знати про джерело й матеріал.
 *
 * Те саме, що й у трендах, і з тієї ж причини: питання одне — «незвично багато
 * для цього місця». Рядок сховища ці поля має, тож підходить як є; знання ж про
 * базу лишається по той бік.
 */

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
