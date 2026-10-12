/** Таблиці розвідки: канали ніші та їхні відео, джерела новин та їхні матеріали, інтерес до тем. */
import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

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

/**
 * Короткий зміст новини — складений моделлю на прохання.
 *
 * Спільний для всіх наших каналів, як і сама новина: стаття одна й та сама,
 * хоч би в чиїй стрічці її показали. Іде разом із новиною, коли ту прибирають.
 */
export const newsSummaries = sqliteTable("news_summaries", {
	storyId: text("story_id").primaryKey().references(() => newsStories.id, { onDelete: "cascade" } ),
	/** Відповідь моделі як є: суть і пункти з неї розбираються при читанні. */
	text: text().notNull(),
	basis: text().notNull(),
	sourceUrl: text("source_url").notNull(),
	provider: text().notNull(),
	model: text().notNull(),
	modelTitle: text("model_title").notNull(),
	costUsd: real("cost_usd").default(0).notNull(),
	createdAt: integer("created_at").notNull(),
});

/** Наскільки новина пасує тематиці нашого каналу — 0–10, з причиною. */
export const newsFits = sqliteTable("news_fits", {
	owner: text().notNull(),
	storyId: text("story_id").notNull().references(() => newsStories.id, { onDelete: "cascade" } ),
	score: integer().notNull(),
	why: text().notNull(),
	profile: text().notNull(),
	model: text().notNull(),
	modelTitle: text("model_title").notNull(),
	createdAt: integer("created_at").notNull(),
},
(table) => [
	primaryKey({ columns: [table.owner, table.storyId], name: "news_fits_owner_story_id_pk"})
]);

/** Остання невдала спроба «коротко» — доки наступна не вдасться. */
export const newsSummaryErrors = sqliteTable("news_summary_errors", {
	owner: text().notNull(),
	storyId: text("story_id").notNull().references(() => newsStories.id, { onDelete: "cascade" } ),
	message: text().notNull(),
	at: integer().notNull(),
},
(table) => [
	primaryKey({ columns: [table.owner, table.storyId], name: "news_summary_errors_owner_story_id_pk"})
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

/**
 * Тема, за інтересом до якої стежить наш канал.
 *
 * Назва — і підпис, і те, що шукається: у заголовках Hacker News і в назвах
 * відео ніші. Стаття Вікіпедії — свій ключ, бо її назва рідко збігається з
 * темою дослівно («React» — це сторінка неоднозначності).
 */
export const interestTopics = sqliteTable("interest_topics", {
	id: integer().primaryKey({ autoIncrement: true }),
	owner: text().notNull(),
	title: text().notNull(),
	wiki: text(),
	addedAt: integer("added_at").notNull(),
},
(table) => [
	index("interest_topics_owner_idx").on(table.owner),
]);

/** Ряд одного джерела: що з нього вже прочитано й чи вдалось. Спільний для всіх тем. */
export const interestSeries = sqliteTable("interest_series", {
	source: text().notNull(),
	key: text().notNull(),
	/** Що вже прочитано — звідки дочитувати хвіст. */
	fromDay: integer("from_day"),
	toDay: integer("to_day"),
	checkedAt: integer("checked_at"),
	error: text(),
},
(table) => [
	primaryKey({ columns: [table.source, table.key], name: "interest_series_source_key_pk"})
]);

/**
 * Значення ряду за добу. Нуль — прочитаний нуль; доби без точки невідомі.
 * `day` — номер доби від 1970-01-01 за UTC.
 */
export const interestPoints = sqliteTable("interest_points", {
	source: text().notNull(),
	key: text().notNull(),
	day: integer().notNull(),
	value: real().notNull(),
},
(table) => [
	primaryKey({ columns: [table.source, table.key, table.day], name: "interest_points_source_key_day_pk"})
]);
