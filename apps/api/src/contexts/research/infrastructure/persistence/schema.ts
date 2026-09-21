/**
 * Таблиці розвідки: канали ніші та їхні відео, джерела новин та їхні матеріали.
 *
 * Обидві половини влаштовані однаково — довідник, стрічка і журнал обходів, —
 * бо питання до них одне: що зайшло краще, ніж зазвичай заходить.
 */
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const trendChannels = sqliteTable("trend_channels", {
	id: text().primaryKey(),
	title: text().notNull(),
	handle: text(),
	uploads: text().notNull(),
	thumb: text(),
	subs: integer(),
	enabled: integer().default(1).notNull(),
	addedAt: integer("added_at").notNull(),
	checkedAt: integer("checked_at"),
	median: integer(),
	sample: integer().default(0).notNull(),
	error: text(),
});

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
	hidden: integer().default(0).notNull(),
},
(table) => [
	index("trend_videos_channel_idx").on(table.channelId),
	index("trend_videos_fresh_idx").on(table.publishedAt),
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
});

export const newsSources = sqliteTable("news_sources", {
	id: text().primaryKey(),
	kind: text().notNull(),
	title: text().notNull(),
	url: text().default("").notNull(),
	enabled: integer().default(1).notNull(),
	addedAt: integer("added_at").notNull(),
	checkedAt: integer("checked_at"),
	median: integer(),
	sample: integer().default(0).notNull(),
	error: text(),
});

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
	hidden: integer().default(0).notNull(),
},
(table) => [
	index("news_stories_source_idx").on(table.sourceId),
	index("news_stories_fresh_idx").on(table.publishedAt),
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
});
