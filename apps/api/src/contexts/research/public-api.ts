/**
 * Контекст розвідки: чим зайнята ніша і що сталось раніше за відео.
 *
 * Дві половини — тренди й новини — влаштовані однаково: довідник джерел,
 * стрічка знайденого й журнал обходів. Питання до обох теж одне: що зайшло
 * краще, ніж зазвичай заходить, і чи встиг хтось про це зняти.
 *
 * Ніша в кожного нашого каналу своя, тож і розвідка своя: список конкурентів і
 * джерел, приховане, журнал обходів. Спільне лише те, що однакове для всіх, —
 * картки чужих каналів і самі новини.
 *
 * Нічого не публікує й нічого не виробляє. Єдина ниточка назовні — форма
 * нового відео, куди з дошки переносять тему; робить це інтерфейс, а не цей
 * контекст.
 */

import { adoptTrends } from "./application/trends/board";
import { adoptNews } from "./application/news/board";

export {
  board,
  closeInterruptedSweeps,
  copyTrends,
  discover,
  follow,
  hide,
  isSortKey,
  sweep,
  toggle,
  unfollow,
  watchTrends,
  type BoardChannel,
  type BoardFilters,
  type SortDir,
  type SortKey,
  type TrendBoard,
} from "./application/trends/board";

export {
  setSummaryModel,
  summarizeStory,
  summaryModel,
  SummaryError,
} from "./application/news/summary";

/**
 * Текст джерела цілком — для сценарію. Сервер читає посилання сам, а сторінку,
 * яку малює JavaScript, відкриває браузер: вбудований WebFetch моделі її б не
 * прочитав.
 */
export { readSource, type SourceText } from "./application/sources";

/** Назви для нового відео — з кнопки у формі. */
export { titleIdeas, TitleIdeasError, type TitleIdeasInput } from "./application/titles/ideas";

export {
  addDefaultSources,
  addFeed,
  closeInterruptedNewsSweeps,
  copyNews,
  dropSource,
  hideStory,
  isStorySort,
  newsBoard,
  seedSources,
  sweepNews,
  toggleSource,
  watchNews,
  type NewsBoard,
  type NewsFilters,
  type NewsSource,
  type NewsStory,
  type StorySort,
} from "./application/news/board";

/**
 * Розвідка, складена ще без каналу, — першому підключеному.
 *
 * Кличе публікація в мить першого підключення: тоді ж перший канал забирає й
 * відео, заведені до нього.
 */
export function adoptOrphans(owner: string) {
  adoptTrends(owner);
  adoptNews(owner);
}
