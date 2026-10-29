-- Монетизація: канал у Партнерській програмі й дохід в аналітиці.
--
-- `youtube_channels.monetize` — галочка каналу: 1 — картки нових відео стоять
-- із монетизацією. NULL — не відповідали, тобто без неї.
--
-- `analytics_revenue_days` — орієнтовний дохід за день із YouTube Analytics:
-- каналу цілком (`video_id` порожній) і кожного відео. Дні без жодного цента
-- рядків не мають — які дні покрито, каже `analytics_sync.revenue_from/to`,
-- так само як у показів.
--
-- Нова таблиця й нові колонки, наявного не чіпають. Руками, як і попередні.
ALTER TABLE `youtube_channels` ADD `monetize` integer;
--> statement-breakpoint
CREATE TABLE `analytics_revenue_days` (
	`channel_id` text NOT NULL,
	`video_id` text DEFAULT '' NOT NULL,
	`day` text NOT NULL,
	`revenue` real DEFAULT 0 NOT NULL,
	`ad_revenue` real DEFAULT 0 NOT NULL,
	`premium_revenue` real DEFAULT 0 NOT NULL,
	`gross_revenue` real DEFAULT 0 NOT NULL,
	`monetized_playbacks` integer DEFAULT 0 NOT NULL,
	`ad_impressions` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`channel_id`, `video_id`, `day`)
);
--> statement-breakpoint
ALTER TABLE `analytics_sync` ADD `revenue_from` text;
--> statement-breakpoint
ALTER TABLE `analytics_sync` ADD `revenue_to` text;
--> statement-breakpoint
ALTER TABLE `analytics_sync` ADD `revenue_problem` text;
--> statement-breakpoint
ALTER TABLE `analytics_sync` ADD `revenue_needs` text;
