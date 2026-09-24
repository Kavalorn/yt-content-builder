-- Аналітика вглиб: час перегляду, утримання, джерела, аудиторія, покази.
--
-- До цієї міграції все про канал складалось із лічильників Data API — «скільки
-- зараз», — і з наших щоденних знімків цих лічильників. YouTube Analytics
-- віддає історію від першого дня каналу, але питати її щоразу, як відкрили
-- сторінку, — це секунди очікування й чужа квота. Тож усе, що прийшло звідти,
-- лежить тут, а сторінка рахує над цим, не виходячи в мережу.
--
-- Руками, як і попередні: знімок схеми тут ведеться лише для першої.

-- Відео каналу знають про себе трохи більше: чи вийшли вже, і з яких
-- розділів складаються (із опису — там їх і пише крок публікації).
ALTER TABLE `channel_videos` ADD `privacy` text;
--> statement-breakpoint
ALTER TABLE `channel_videos` ADD `scheduled_at` integer;
--> statement-breakpoint
ALTER TABLE `channel_videos` ADD `chapters_json` text;
--> statement-breakpoint
-- Канал за днями — так, як його рахує YouTube Analytics.
CREATE TABLE `analytics_channel_days` (
	`channel_id` text NOT NULL,
	`day` text NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`minutes` real DEFAULT 0 NOT NULL,
	`avg_view_sec` real,
	`avg_view_pct` real,
	`subs_gained` integer DEFAULT 0 NOT NULL,
	`subs_lost` integer DEFAULT 0 NOT NULL,
	`likes` integer DEFAULT 0 NOT NULL,
	`comments` integer DEFAULT 0 NOT NULL,
	`shares` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`channel_id`, `day`)
);
--> statement-breakpoint
-- Кожне відео за днями, від дня виходу.
CREATE TABLE `analytics_video_days` (
	`video_id` text NOT NULL,
	`channel_id` text NOT NULL,
	`day` text NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`minutes` real DEFAULT 0 NOT NULL,
	`avg_view_sec` real,
	`avg_view_pct` real,
	`subs_gained` integer DEFAULT 0 NOT NULL,
	`subs_lost` integer DEFAULT 0 NOT NULL,
	`likes` integer DEFAULT 0 NOT NULL,
	`comments` integer DEFAULT 0 NOT NULL,
	`shares` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`video_id`, `day`)
);
--> statement-breakpoint
CREATE INDEX `analytics_video_days_channel_idx` ON `analytics_video_days` (`channel_id`, `day`);
--> statement-breakpoint
-- Покази мініатюр і CTR — зі щоденних звітів Reporting API.
CREATE TABLE `analytics_reach_days` (
	`video_id` text NOT NULL,
	`channel_id` text NOT NULL,
	`day` text NOT NULL,
	`impressions` integer DEFAULT 0 NOT NULL,
	`ctr` real DEFAULT 0 NOT NULL,
	PRIMARY KEY(`video_id`, `day`)
);
--> statement-breakpoint
CREATE INDEX `analytics_reach_days_channel_idx` ON `analytics_reach_days` (`channel_id`, `day`);
--> statement-breakpoint
-- Розклади за проміжок: джерела, країни, вік, пристрої, утримання. `video_id`
-- порожній — розклад каналу цілком.
CREATE TABLE `analytics_slices` (
	`channel_id` text NOT NULL,
	`video_id` text DEFAULT '' NOT NULL,
	`kind` text NOT NULL,
	`period` text NOT NULL,
	`start_day` text NOT NULL,
	`end_day` text NOT NULL,
	`fetched_at` integer NOT NULL,
	`rows_json` text NOT NULL,
	PRIMARY KEY(`channel_id`, `video_id`, `kind`, `period`)
);
--> statement-breakpoint
-- Стан завантаження каналу: коли ходили, до якого дня є числа, що заважає.
CREATE TABLE `analytics_sync` (
	`channel_id` text PRIMARY KEY NOT NULL,
	`synced_at` integer,
	`attempt_at` integer,
	`through` text,
	`problem` text,
	`needs` text,
	`enable_url` text,
	`reach_job` text,
	`reach_job_at` integer,
	`reach_after` text,
	`reach_from` text,
	`reach_to` text,
	`reach_problem` text,
	`reach_needs` text,
	`reach_enable_url` text
);
