-- Люди, за якими стежить наш канал, і що вони пишуть: поки на X, далі — й деінде.
--
-- Влаштовано, як джерела новин: акаунт один на всіх (`people_accounts`), а
-- список у кожного каналу свій (`people_follows`). Пост теж спільний — він
-- той самий, хоч би в чиїй стрічці його показали.
--
-- Id акаунта — `x:<handle>` у нижньому регістрі: сторінку профілю відкривають
-- за ім'ям, тож перейменування однаково виглядало б як нова людина.
-- `prev_*` — попередній замір, щоб бачити, що набирає обертів.
--
-- Нові таблиці, нічого наявного не чіпають. Руками, як і попередні.
CREATE TABLE `people_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`platform` text NOT NULL,
	`handle` text NOT NULL,
	`name` text NOT NULL,
	`avatar` text,
	`followers` integer,
	`added_at` integer NOT NULL,
	`checked_at` integer,
	`error` text
);
--> statement-breakpoint
CREATE TABLE `people_follows` (
	`owner` text NOT NULL,
	`account_id` text NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`added_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `account_id`),
	FOREIGN KEY (`account_id`) REFERENCES `people_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `people_posts` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`url` text NOT NULL,
	`text` text NOT NULL,
	`published_at` integer NOT NULL,
	`first_seen` integer NOT NULL,
	`seen_at` integer NOT NULL,
	`pinned` integer DEFAULT 0 NOT NULL,
	`quote_json` text,
	`media_json` text,
	`likes` integer,
	`reposts` integer,
	`replies` integer,
	`quotes` integer,
	`bookmarks` integer,
	`views` integer,
	`prev_likes` integer,
	`prev_views` integer,
	`prev_seen` integer,
	FOREIGN KEY (`account_id`) REFERENCES `people_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `people_posts_account_idx` ON `people_posts` (`account_id`);
--> statement-breakpoint
CREATE INDEX `people_posts_fresh_idx` ON `people_posts` (`published_at`);
--> statement-breakpoint
CREATE TABLE `people_sweeps` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`started_at` integer NOT NULL,
	`finished_at` integer,
	`reason` text DEFAULT 'hand' NOT NULL,
	`accounts` integer DEFAULT 0 NOT NULL,
	`posts` integer DEFAULT 0 NOT NULL,
	`fresh` integer DEFAULT 0 NOT NULL,
	`error` text,
	`owner` text
);
