-- Аналітика власного каналу: що на ньому зараз і що було раніше.
--
-- Лише нові таблиці. Drizzle-kit на цій базі пропонує заразом перебудувати
-- половину наявних — це артефакт того, що знімок схеми тут ведеться лише для
-- першої міграції, а не опис справжньої розбіжності. Тому міграція, як і дві
-- попередні, написана руками.
CREATE TABLE `channel_videos` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`published_at` integer NOT NULL,
	`duration_sec` integer DEFAULT 0 NOT NULL,
	`thumb` text,
	`views` integer DEFAULT 0 NOT NULL,
	`likes` integer,
	`comments` integer,
	`job_id` text,
	`first_seen` integer NOT NULL,
	`seen_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `channel_videos_published_idx` ON `channel_videos` (`published_at`);
--> statement-breakpoint
CREATE TABLE `channel_days` (
	`day` text PRIMARY KEY NOT NULL,
	`ts` integer NOT NULL,
	`subs` integer,
	`views` integer DEFAULT 0 NOT NULL,
	`video_count` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `video_days` (
	`video_id` text NOT NULL,
	`day` text NOT NULL,
	`ts` integer NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`likes` integer,
	`comments` integer,
	PRIMARY KEY(`video_id`, `day`),
	FOREIGN KEY (`video_id`) REFERENCES `channel_videos`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `video_days_day_idx` ON `video_days` (`day`);
