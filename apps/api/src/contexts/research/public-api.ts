/**
 * Контекст розвідки: чим зайнята ніша і що сталось раніше за відео.
 *
 * Дві половини — тренди й новини — влаштовані однаково: довідник джерел,
 * стрічка знайденого й журнал обходів. Питання до обох теж одне: що зайшло
 * краще, ніж зазвичай заходить, і чи встиг хтось про це зняти.
 *
 * Нічого не публікує й нічого не виробляє. Єдина ниточка назовні — форма
 * нового відео, куди з дошки переносять тему; робить це інтерфейс, а не цей
 * контекст.
 */

export {
  board,
  closeInterruptedSweeps,
  discover,
  follow,
  hide,
  ideasEnabled,
  niche,
  suggest,
  suggestIdeas,
  sweep,
  toggle,
  unfollow,
  watchTrends,
  type BoardChannel,
  type BoardFilters,
  type SortKey,
  type TrendBoard,
} from "./application/trends/board";

export {
  addFeed,
  closeInterruptedNewsSweeps,
  dropSource,
  hideStory,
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
