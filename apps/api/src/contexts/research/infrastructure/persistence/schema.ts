/**
 * Таблиці розвідки: канали ніші та їхні відео, джерела новин та їхні матеріали.
 *
 * Обидві половини влаштовані однаково — довідник, стрічка і журнал обходів, —
 * бо питання до них одне: що зайшло краще, ніж зазвичай заходить.
 *
 * Довідник і стрічка спільні: чужий канал чи Hacker News однакові, хто б на них
 * не дивився, і обходити їх двічі заради двох наших каналів — це подвійна
 * квота за ті самі числа. Своє в кожного нашого каналу — список (`*_follows`),
 * приховане з дошки (`*_hidden`) і журнал обходів. `owner` — id нашого каналу;
 * порожній рядок — список, складений, коли каналу ще не було: його забирає
 * перший підключений.
 */
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const trendChannels = sqliteTable("trend_channels", {
	id: text().primaryKey(),
	title: text().notNull(),
	handle: text(),
	uploads: text().notNull(),
	thumb: text(),
	subs: integer(),
	addedAt: integer("added_at").notNull(),
	checkedAt: integer("checked_at"),
	median: integer(),
	sample: integer().default(0).notNull(),
	error: text(),
});

/** За ким стежить наш канал. Вимкнений лишається в списку, але в обхід не йде. */
export const trendFollows = sqliteTable("trend_follows", {
	owner: text().notNull(),
	channelId: text("channel_id").notNull().references(() => trendChannels.id, { onDelete: "cascade" } ),
	enabled: integer().default(1).notNull(),
	addedAt: integer("added_at").notNull(),
},
(table) => [
	primaryKey({ columns: [table.owner, table.channelId], name: "trend_follows_owner_channel_id_pk"})
]);

export const trendVideos = sqliteTable("trend_videos", {
	id: text().primaryKey(),
	channelId: text("channel_id").notNull().references(() => trendChannels.id, { onDelete: "cascade" } ),
	title: text().notNull(),
	publishedAt: integer("published_at").notNull(),
	durationSec: integer("duration_sec").default(0).notNull(),
	views: integer().default(0).notNull(),
	likes: integer(),
	comments: integer(),
	thumb: text(),
	firstSeen: integer("first_seen").notNull(),
	seenAt: integer("seen_at").notNull(),
	prevViews: integer("prev_views"),
	prevSeen: integer("prev_seen"),
},
(table) => [
	index("trend_videos_channel_idx").on(table.channelId),
	index("trend_videos_fresh_idx").on(table.publishedAt),
]);

/** Прибране з дошки рукою — у кожного каналу своє. */
export const trendHidden = sqliteTable("trend_hidden", {
	owner: text().notNull(),
	videoId: text("video_id").notNull().references(() => trendVideos.id, { onDelete: "cascade" } ),
},
(table) => [
	primaryKey({ columns: [table.owner, table.videoId], name: "trend_hidden_owner_video_id_pk"})
]);

export const trendSweeps = sqliteTable("trend_sweeps", {
	id: integer().primaryKey({ autoIncrement: true }),
	startedAt: integer("started_at").notNull(),
	finishedAt: integer("finished_at"),
	reason: text().default("hand").notNull(),
	channels: integer().default(0).notNull(),
	videos: integer().default(0).notNull(),
	fresh: integer().default(0).notNull(),
	units: integer().default(0).notNull(),
	error: text(),
	owner: text(),
});

export const newsSources = sqliteTable("news_sources", {
	id: text().primaryKey(),
	kind: text().notNull(),
	title: text().notNull(),
	url: text().default("").notNull(),
	addedAt: integer("added_at").notNull(),
	checkedAt: integer("checked_at"),
	median: integer(),
	sample: integer().default(0).notNull(),
	error: text(),
});

/** Які джерела читає наш канал. */
export const newsFollows = sqliteTable("news_follows", {
	owner: text().notNull(),
	sourceId: text("source_id").notNull().references(() => newsSources.id, { onDelete: "cascade" } ),
	enabled: integer().default(1).notNull(),
	addedAt: integer("added_at").notNull(),
},
(table) => [
	primaryKey({ columns: [table.owner, table.sourceId], name: "news_follows_owner_source_id_pk"})
]);

export const newsStories = sqliteTable("news_stories", {
	id: text().primaryKey(),
	sourceId: text("source_id").notNull().references(() => newsSources.id, { onDelete: "cascade" } ),
	title: text().notNull(),
	url: text().notNull(),
	discussion: text(),
	author: text(),
	publishedAt: integer("published_at").notNull(),
	firstSeen: integer("first_seen").notNull(),
	seenAt: integer("seen_at").notNull(),
	score: integer(),
	comments: integer(),
	prevScore: integer("prev_score"),
	prevSeen: integer("prev_seen"),
},
(table) => [
	index("news_stories_source_idx").on(table.sourceId),
	index("news_stories_fresh_idx").on(table.publishedAt),
]);

export const newsHidden = sqliteTable("news_hidden", {
	owner: text().notNull(),
	storyId: text("story_id").notNull().references(() => newsStories.id, { onDelete: "cascade" } ),
},
(table) => [
	primaryKey({ columns: [table.owner, table.storyId], name: "news_hidden_owner_story_id_pk"})
]);

export const newsSweeps = sqliteTable("news_sweeps", {
	id: integer().primaryKey({ autoIncrement: true }),
	startedAt: integer("started_at").notNull(),
	finishedAt: integer("finished_at"),
	reason: text().default("hand").notNull(),
	sources: integer().default(0).notNull(),
	stories: integer().default(0).notNull(),
	fresh: integer().default(0).notNull(),
	error: text(),
	owner: text(),
});
