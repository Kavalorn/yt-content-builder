/**
 * Книга витрат квоти YouTube Data API.
 *
 * Своя, бо Google не віддає залишку: він рахується з власних записів за
 * тихоокеанську добу. `job_id` навмисно без зовнішнього ключа — витрата
 * лишається в книзі й тоді, коли задачу прибрали.
 */
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const youtubeQuota = sqliteTable("youtube_quota", {
	id: integer().primaryKey({ autoIncrement: true }),
	ts: integer().notNull(),
	day: text().notNull(),
	op: text().notNull(),
	cost: integer().default(0).notNull(),
	jobId: text("job_id"),
	note: text(),
},
(table) => [
	index("youtube_quota_day_idx").on(table.day, table.id),
]);
