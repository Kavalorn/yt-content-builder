-- Знімок бази, з якою застосунок жив до переходу на Drizzle.
-- На робочій базі ця міграція лише позначається застосованою: таблиці в ній
-- уже є. На чистій машині вона їх і створює.
CREATE TABLE `jobs` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`target_sec` integer NOT NULL,
	`slug` text,
	`composition_id` text,
	`voice` text NOT NULL,
	`research` integer DEFAULT 1 NOT NULL,
	`music_mode` text DEFAULT 'pick' NOT NULL,
	`music_track` text,
	`music_duration_sec` real,
	`status` text DEFAULT 'pending' NOT NULL,
	`state_json` text DEFAULT '{}' NOT NULL,
	`cost_usd` real DEFAULT 0 NOT NULL,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`script_session_id` text,
	`scenes_session_id` text,
	`scenes_primed` integer DEFAULT 0 NOT NULL,
	`profiles_json` text DEFAULT '{}' NOT NULL,
	`music_pool_json` text DEFAULT '[]' NOT NULL,
	`refs_json` text DEFAULT '[]' NOT NULL,
	`script_mode` text DEFAULT 'write' NOT NULL,
	`script_text` text DEFAULT '' NOT NULL,
	`thumb_mode` text DEFAULT 'design' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `job_steps` (
	`job_id` text NOT NULL,
	`key` text NOT NULL,
	`idx` integer NOT NULL,
	`mode` text DEFAULT 'auto' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`interacted` integer DEFAULT 0 NOT NULL,
	`started_at` integer,
	`finished_at` integer,
	`cost_usd` real DEFAULT 0 NOT NULL,
	`artifacts_json` text DEFAULT '{}' NOT NULL,
	`error` text,
	`redo` integer DEFAULT 0 NOT NULL,
	`worked_ms` integer DEFAULT 0 NOT NULL,
	`started_ok` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`job_id`, `key`),
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`job_id` text NOT NULL,
	`step_key` text,
	`ts` integer NOT NULL,
	`level` text DEFAULT 'info' NOT NULL,
	`message` text NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `events_job_idx` ON `events` (`job_id`,`id`);--> statement-breakpoint
CREATE TABLE `claude_calls` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`job_id` text NOT NULL,
	`step_key` text NOT NULL,
	`label` text NOT NULL,
	`session_id` text,
	`resumed` integer DEFAULT 0 NOT NULL,
	`model` text,
	`ts` integer NOT NULL,
	`duration_ms` integer DEFAULT 0 NOT NULL,
	`cost_usd` real DEFAULT 0 NOT NULL,
	`num_turns` integer DEFAULT 0 NOT NULL,
	`in_tokens` integer DEFAULT 0 NOT NULL,
	`out_tokens` integer DEFAULT 0 NOT NULL,
	`cache_write` integer DEFAULT 0 NOT NULL,
	`cache_read` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `calls_session_idx` ON `claude_calls` (`session_id`);--> statement-breakpoint
CREATE INDEX `calls_job_idx` ON `claude_calls` (`job_id`,`id`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `youtube_quota` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`ts` integer NOT NULL,
	`day` text NOT NULL,
	`op` text NOT NULL,
	`cost` integer DEFAULT 0 NOT NULL,
	`job_id` text,
	`note` text
);
--> statement-breakpoint
CREATE INDEX `youtube_quota_day_idx` ON `youtube_quota` (`day`,`id`);--> statement-breakpoint
CREATE TABLE `trend_channels` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`handle` text,
	`uploads` text NOT NULL,
	`thumb` text,
	`subs` integer,
	`enabled` integer DEFAULT 1 NOT NULL,
	`added_at` integer NOT NULL,
	`checked_at` integer,
	`median` integer,
	`sample` integer DEFAULT 0 NOT NULL,
	`error` text
);
--> statement-breakpoint
CREATE TABLE `trend_videos` (
	`id` text PRIMARY KEY,
	`channel_id` text NOT NULL,
	`title` text NOT NULL,
	`published_at` integer NOT NULL,
	`duration_sec` integer DEFAULT 0 NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`likes` integer,
	`comments` integer,
	`thumb` text,
	`first_seen` integer NOT NULL,
	`seen_at` integer NOT NULL,
	`prev_views` integer,
	`prev_seen` integer,
	`hidden` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`channel_id`) REFERENCES `trend_channels`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `trend_videos_channel_idx` ON `trend_videos` (`channel_id`);--> statement-breakpoint
CREATE INDEX `trend_videos_fresh_idx` ON `trend_videos` (`published_at`);--> statement-breakpoint
CREATE TABLE `trend_sweeps` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`started_at` integer NOT NULL,
	`finished_at` integer,
	`reason` text DEFAULT 'hand' NOT NULL,
	`channels` integer DEFAULT 0 NOT NULL,
	`videos` integer DEFAULT 0 NOT NULL,
	`fresh` integer DEFAULT 0 NOT NULL,
	`units` integer DEFAULT 0 NOT NULL,
	`error` text
);
--> statement-breakpoint
CREATE TABLE `news_sources` (
	`id` text PRIMARY KEY,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`url` text DEFAULT '' NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`added_at` integer NOT NULL,
	`checked_at` integer,
	`median` integer,
	`sample` integer DEFAULT 0 NOT NULL,
	`error` text
);
--> statement-breakpoint
CREATE TABLE `news_stories` (
	`id` text PRIMARY KEY,
	`source_id` text NOT NULL,
	`title` text NOT NULL,
	`url` text NOT NULL,
	`discussion` text,
	`author` text,
	`published_at` integer NOT NULL,
	`first_seen` integer NOT NULL,
	`seen_at` integer NOT NULL,
	`score` integer,
	`comments` integer,
	`prev_score` integer,
	`prev_seen` integer,
	`hidden` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `news_sources`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `news_stories_source_idx` ON `news_stories` (`source_id`);--> statement-breakpoint
CREATE INDEX `news_stories_fresh_idx` ON `news_stories` (`published_at`);--> statement-breakpoint
CREATE TABLE `news_sweeps` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`started_at` integer NOT NULL,
	`finished_at` integer,
	`reason` text DEFAULT 'hand' NOT NULL,
	`sources` integer DEFAULT 0 NOT NULL,
	`stories` integer DEFAULT 0 NOT NULL,
	`fresh` integer DEFAULT 0 NOT NULL,
	`error` text
);
--> statement-breakpoint
CREATE TABLE `drafts` (
	`id` text PRIMARY KEY,
	`title` text DEFAULT '' NOT NULL,
	`hint` text DEFAULT '' NOT NULL,
	`body_json` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `job_notes` (
	`id` text PRIMARY KEY,
	`job_id` text NOT NULL,
	`text` text DEFAULT '' NOT NULL,
	`shots_json` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `notes_job_idx` ON `job_notes` (`job_id`,`created_at`);
