/**
 * Таблиці контексту публікації: книга витрат квоти, підключені канали й
 * A/B-тести викладених відео.
 */
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Книга витрат квоти YouTube Data API. */
export const youtubeQuota = sqliteTable("youtube_quota", {
	id: integer().primaryKey({ autoIncrement: true }),
	ts: integer().notNull(),
	day: text().notNull(),
	op: text().notNull(),
	cost: integer().default(0).notNull(),
	jobId: text("job_id"),
	note: text(),
	project: text(),
},
(table) => [
	index("youtube_quota_day_idx").on(table.project, table.day, table.id),
]);

/** Підключені канали — по рядку на канал. */
export const youtubeChannels = sqliteTable("youtube_channels", {
	id: text().primaryKey(),
	title: text().notNull(),
	handle: text(),
	thumb: text(),
	email: text(),
	tokensJson: text("tokens_json"),
	problem: text(),
	contactEmail: text("contact_email"),
	connectedAt: integer("connected_at"),
	addedAt: integer("added_at").notNull(),
	videoApp: text("video_app"),
	language: text(),
	categoryId: text("category_id"),
	privacy: text(),
	musicCaption: text("music_caption"),
	musicBpm: integer("music_bpm"),
	niche: text(),
	/** Години виходу пн…нд, JSON-масив `"HH:MM"`. NULL — типові. */
	publishTimes: text("publish_times"),
	clientId: text("client_id"),
	/** Канал у Партнерській програмі: 1 — так, 0 — ні, NULL — не відповідали (тобто ні). */
	monetize: integer(),
});

/** A/B-тест назви й мініатюри — по рядку на викладене відео. */
export const abTests = sqliteTable("ab_tests", {
	videoId: text("video_id").primaryKey(),
	jobId: text("job_id").notNull(),
	channelId: text("channel_id").notNull(),
	createdAt: integer("created_at").notNull(),
	thumbsJson: text("thumbs_json").notNull(),
	titlesJson: text("titles_json").notNull(),
	launchedAt: integer("launched_at"),
	checkedAt: integer("checked_at"),
	problem: text(),
	decidedAt: integer("decided_at"),
	keptThumb: integer("kept_thumb"),
	keptTitle: integer("kept_title"),
},
(table) => [
	index("ab_tests_job_idx").on(table.jobId),
]);
