/** Таблиці розвідки: канали ніші та їхні відео, джерела новин та їхні матеріали, інтерес до тем, люди та їхні пости, прочитане з підписок. */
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
	/** Коли ввімкнули «повідомляти про нове»; `null` — не повідомляти. */
	notifySince: integer("notify_since"),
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
	/** Вірусність 0–10 з того самого виклику; `null` — оцінено ще до неї. */
	viral: integer(),
	viralWhy: text("viral_why"),
	/** Чи можна спробувати руками: `now`, `announced`, `rumor`, `none`; `null` — оцінено ще до неї. */
	access: text(),
	accessHow: text("access_how"),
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

/** Акаунт людини на майданчику — один на всі наші канали. Id — `x:<handle>`. */
export const peopleAccounts = sqliteTable("people_accounts", {
	id: text().primaryKey(),
	platform: text().notNull(),
	handle: text().notNull(),
	name: text().notNull(),
	avatar: text(),
	followers: integer(),
	addedAt: integer("added_at").notNull(),
	checkedAt: integer("checked_at"),
	error: text(),
	/** Своя зноска «хто це» — рукою; спільна для всіх каналів. */
	note: text(),
	/** Опис із профілю на майданчику — оновлюється з кожним читанням. */
	bio: text(),
});

/** За ким стежить наш канал. Вимкнений лишається в списку, але в обхід не йде. */
export const peopleFollows = sqliteTable("people_follows", {
	owner: text().notNull(),
	accountId: text("account_id").notNull().references(() => peopleAccounts.id, { onDelete: "cascade" } ),
	enabled: integer().default(1).notNull(),
	addedAt: integer("added_at").notNull(),
	/** Коли ввімкнули «повідомляти про нове»; `null` — не повідомляти. */
	notifySince: integer("notify_since"),
},
(table) => [
	primaryKey({ columns: [table.owner, table.accountId], name: "people_follows_owner_account_id_pk"})
]);

export const peoplePosts = sqliteTable("people_posts", {
	id: text().primaryKey(),
	accountId: text("account_id").notNull().references(() => peopleAccounts.id, { onDelete: "cascade" } ),
	url: text().notNull(),
	text: text().notNull(),
	publishedAt: integer("published_at").notNull(),
	firstSeen: integer("first_seen").notNull(),
	seenAt: integer("seen_at").notNull(),
	pinned: integer().default(0).notNull(),
	/** Процитований пост: `PeopleQuote` у JSON. */
	quoteJson: text("quote_json"),
	/** Картинки й відео: `PeopleMedia[]` у JSON. */
	mediaJson: text("media_json"),
	likes: integer(),
	reposts: integer(),
	replies: integer(),
	quotes: integer(),
	bookmarks: integer(),
	views: integer(),
	prevLikes: integer("prev_likes"),
	prevViews: integer("prev_views"),
	prevSeen: integer("prev_seen"),
},
(table) => [
	index("people_posts_account_idx").on(table.accountId),
	index("people_posts_fresh_idx").on(table.publishedAt),
]);

/** Переклад поста українською — спільний для всіх каналів, іде разом із постом. */
export const peopleTranslations = sqliteTable("people_translations", {
	postId: text("post_id").primaryKey().references(() => peoplePosts.id, { onDelete: "cascade" } ),
	/** Текст поста, з якого перекладали: відредагований пост — уже інший текст. */
	source: text().notNull(),
	text: text().notNull(),
	quote: text(),
	provider: text().notNull(),
	model: text().notNull(),
	modelTitle: text("model_title").notNull(),
	costUsd: real("cost_usd").default(0).notNull(),
	createdAt: integer("created_at").notNull(),
});

/**
 * Короткий зміст поста — як `news_summaries`, але для постів людей. Спільний
 * для всіх каналів і пам'ятає текст, з якого складений: відредагований пост —
 * уже інший текст.
 */
export const peopleSummaries = sqliteTable("people_summaries", {
	postId: text("post_id").primaryKey().references(() => peoplePosts.id, { onDelete: "cascade" } ),
	source: text().notNull(),
	/** Відповідь моделі як є: суть і пункти з неї розбираються при читанні. */
	text: text().notNull(),
	sourceUrl: text("source_url").notNull(),
	provider: text().notNull(),
	model: text().notNull(),
	modelTitle: text("model_title").notNull(),
	costUsd: real("cost_usd").default(0).notNull(),
	createdAt: integer("created_at").notNull(),
});

/** Наскільки пост пасує тематиці нашого каналу — як `news_fits`. */
export const peopleFits = sqliteTable("people_fits", {
	owner: text().notNull(),
	postId: text("post_id").notNull().references(() => peoplePosts.id, { onDelete: "cascade" } ),
	score: integer().notNull(),
	why: text().notNull(),
	viral: integer(),
	viralWhy: text("viral_why"),
	access: text(),
	accessHow: text("access_how"),
	profile: text().notNull(),
	model: text().notNull(),
	modelTitle: text("model_title").notNull(),
	createdAt: integer("created_at").notNull(),
},
(table) => [
	primaryKey({ columns: [table.owner, table.postId], name: "people_fits_owner_post_id_pk"})
]);

/** Остання невдала спроба «коротко» біля поста — доки наступна не вдасться. */
export const peopleSummaryErrors = sqliteTable("people_summary_errors", {
	owner: text().notNull(),
	postId: text("post_id").notNull().references(() => peoplePosts.id, { onDelete: "cascade" } ),
	message: text().notNull(),
	at: integer().notNull(),
},
(table) => [
	primaryKey({ columns: [table.owner, table.postId], name: "people_summary_errors_owner_post_id_pk"})
]);

export const peopleSweeps = sqliteTable("people_sweeps", {
	id: integer().primaryKey({ autoIncrement: true }),
	startedAt: integer("started_at").notNull(),
	finishedAt: integer("finished_at"),
	reason: text().default("hand").notNull(),
	accounts: integer().default(0).notNull(),
	posts: integer().default(0).notNull(),
	fresh: integer().default(0).notNull(),
	error: text(),
	owner: text(),
});


/** Пост із підписок, позначений прочитаним, — у кожного каналу своє. */
export const peopleRead = sqliteTable("people_read", {
	owner: text().notNull(),
	postId: text("post_id").notNull().references(() => peoplePosts.id, { onDelete: "cascade" } ),
	at: integer().notNull(),
},
(table) => [
	primaryKey({ columns: [table.owner, table.postId], name: "people_read_owner_post_id_pk"})
]);

/** Матеріал із підписок, позначений прочитаним, — у кожного каналу своє. */
export const newsRead = sqliteTable("news_read", {
	owner: text().notNull(),
	storyId: text("story_id").notNull().references(() => newsStories.id, { onDelete: "cascade" } ),
	at: integer().notNull(),
},
(table) => [
	primaryKey({ columns: [table.owner, table.storyId], name: "news_read_owner_story_id_pk"})
]);

/**
 * Історія Hacker News — кожна нова, а не лише та, що вже на головній: щоб
 * передбачати, що злетить, треба бачити й те, що не злетіло. Тут останній
 * відомий стан, підсумки й те, що про історію відомо з першої хвилини.
 */
export const hnItems = sqliteTable("hn_items", {
	id: integer().primaryKey(),
	title: text().notNull(),
	url: text(),
	author: text().notNull(),
	/** `story`, `ask` або `show`. */
	kind: text().notNull(),
	createdAt: integer("created_at").notNull(),
	firstSeen: integer("first_seen").notNull(),
	seenAt: integer("seen_at").notNull(),
	score: integer().default(0).notNull(),
	comments: integer().default(0).notNull(),
	/** Місце на головній (1–30) на останньому обході; `null` — не на головній. */
	rank: integer(),
	/** Найвище місце серед перших п'ятисот за весь час; `null` — туди не потрапляла. */
	bestRank: integer("best_rank"),
	/** Коли вперше потрапила на головну. */
	frontAt: integer("front_at"),
	authorKarma: integer("author_karma"),
	/** Коли автор завів акаунт. */
	authorSince: integer("author_since"),
	/** Коли питали про автора; `null` — ще не питали. */
	authorChecked: integer("author_checked"),
	/** Бали й коментарі на 48-й годині — те, з чим порівнюватиме прогноз. */
	finalScore: integer("final_score"),
	finalComments: integer("final_comments"),
	finalAt: integer("final_at"),
	/** Заміри вже проріджено до сітки віку. */
	thinned: integer().default(0).notNull(),
},
(table) => [
	index("hn_items_created_idx").on(table.createdAt),
]);

/** Заміри історії — лише ті, де щось змінилось: бали, коментарі чи місце на головній. */
export const hnSamples = sqliteTable("hn_samples", {
	itemId: integer("item_id").notNull().references(() => hnItems.id, { onDelete: "cascade" } ),
	at: integer().notNull(),
	score: integer().notNull(),
	comments: integer().notNull(),
	rank: integer(),
},
(table) => [
	primaryKey({ columns: [table.itemId, table.at], name: "hn_samples_item_id_at_pk"})
]);

/**
 * Журнал обходів: коли збирач дивився і на які історії. Заміри пишуться лише
 * при зміні, тож без журналу не відрізнити «стояло» від «ніхто не дивився».
 */
export const hnTicks = sqliteTable("hn_ticks", {
	id: integer().primaryKey({ autoIncrement: true }),
	at: integer().notNull(),
	/** `young` — молодші за шість годин, `older` — старші, лише живі. */
	kind: text().notNull(),
	createdFrom: integer("created_from").notNull(),
	createdTo: integer("created_to").notNull(),
	minScore: integer("min_score").default(0).notNull(),
	items: integer().default(0).notNull(),
	/** 0 — рейтинг не прочитався, і місця в цьому обході — попередні. */
	ranked: integer().default(1).notNull(),
	error: text(),
},
(table) => [
	index("hn_ticks_at_idx").on(table.at),
]);
