/** Таблиці сповіщень: що вже пішло в Telegram. */
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Відправлене — щоб не слати двічі. Ключ — подія: `post:<канал>:<id>`,
 * `story:<канал>:<id>`, `job:<задача>:<крок>:<коли став чекати>`.
 * Старе прибирається: пост, якого вже немає, повторно не прийде.
 */
export const telegramSent = sqliteTable("telegram_sent", {
	key: text().primaryKey(),
	at: integer().notNull(),
},
(table) => [
	index("telegram_sent_at_idx").on(table.at),
]);
