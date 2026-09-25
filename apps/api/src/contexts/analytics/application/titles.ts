import { listVideos } from "../infrastructure/channel/store";

/**
 * Назви власних відео каналу, новіші спершу.
 *
 * Сусідам вони потрібні як мірило тематики: розвідка звіряє з ними новину —
 * «чи це про те, що канал знімає». Назва каже про тему точніше за будь-який
 * опис, бо це не намір, а те, що вже вийшло. Заплановані теж ідуть: вони про
 * ту саму тему, просто ще не вийшли.
 */
export const recentTitles = (channelId: string, limit = 20): string[] =>
  listVideos(channelId)
    .slice(0, limit)
    .map((row) => row.title);
