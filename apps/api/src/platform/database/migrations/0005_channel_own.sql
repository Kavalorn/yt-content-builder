-- У каждого канала — своё.
--
-- Після 0004 каналів стало кілька, але все, крім ключів і пошти для опису, у
-- них лишалося спільним: одна відео-аппа, одна мова, одна категорія, один
-- стиль підкладки, один список конкурентів і джерел новин, одна квота. Ця
-- міграція дає кожному каналу своє.
--
-- Нові колонки каналу порожні (NULL) у тих, що вже є: для них це означає «як у
-- config.json», тобто рівно те, що було до міграції. Новий канал заводиться
-- вже зі своїми значеннями.
--
-- Руками, як і попередні: знімок схеми тут ведеться лише для першої.
ALTER TABLE `youtube_channels` ADD `video_app` text;
--> statement-breakpoint
ALTER TABLE `youtube_channels` ADD `language` text;
--> statement-breakpoint
ALTER TABLE `youtube_channels` ADD `category_id` text;
--> statement-breakpoint
ALTER TABLE `youtube_channels` ADD `privacy` text;
--> statement-breakpoint
ALTER TABLE `youtube_channels` ADD `music_caption` text;
--> statement-breakpoint
ALTER TABLE `youtube_channels` ADD `music_bpm` integer;
--> statement-breakpoint
ALTER TABLE `youtube_channels` ADD `niche` text;
--> statement-breakpoint
-- OAuth-клієнт, яким видано згоду каналу. NULL — спільний із config.json.
ALTER TABLE `youtube_channels` ADD `client_id` text;
--> statement-breakpoint
-- Аппа, у якій лежать файли відео. NULL — аппа з config.json: усі наявні
-- відео робились саме в ній.
ALTER TABLE `jobs` ADD `video_app` text;
--> statement-breakpoint
-- Проєкт Google Cloud, чию квоту витрачено. NULL — спільний.
ALTER TABLE `youtube_quota` ADD `project` text;
--> statement-breakpoint
DROP INDEX IF EXISTS `youtube_quota_day_idx`;
--> statement-breakpoint
CREATE INDEX `youtube_quota_day_idx` ON `youtube_quota` (`project`, `day`, `id`);
--> statement-breakpoint
-- ── тренди: хто за ким стежить ─────────────────────────────────────────────
--
-- Чужі канали й їхні відео — публічні дані, однакові для всіх, тож лишаються
-- спільним каталогом: канал, за яким стежать двоє, обходиться раз. Своє в
-- кожного нашого каналу — список (`trend_follows`), приховане з дошки
-- (`trend_hidden`) і журнал обходів.
--
-- Усе, що було досі, переходить до першого каналу: список складали для нього.
-- Каналу ще немає — власник порожній, і список забере перший підключений.
CREATE TABLE `trend_follows` (
	`owner` text NOT NULL,
	`channel_id` text NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`added_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `channel_id`),
	FOREIGN KEY (`channel_id`) REFERENCES `trend_channels`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `trend_follows` (`owner`, `channel_id`, `enabled`, `added_at`)
SELECT
	coalesce((SELECT `id` FROM `youtube_channels` ORDER BY `added_at`, rowid LIMIT 1), ''),
	`id`, `enabled`, `added_at`
FROM `trend_channels`;
--> statement-breakpoint
CREATE TABLE `trend_hidden` (
	`owner` text NOT NULL,
	`video_id` text NOT NULL,
	PRIMARY KEY(`owner`, `video_id`),
	FOREIGN KEY (`video_id`) REFERENCES `trend_videos`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `trend_hidden` (`owner`, `video_id`)
SELECT coalesce((SELECT `id` FROM `youtube_channels` ORDER BY `added_at`, rowid LIMIT 1), ''), `id`
FROM `trend_videos`
WHERE `hidden` = 1;
--> statement-breakpoint
ALTER TABLE `trend_sweeps` ADD `owner` text;
--> statement-breakpoint
UPDATE `trend_sweeps`
SET `owner` = coalesce((SELECT `id` FROM `youtube_channels` ORDER BY `added_at`, rowid LIMIT 1), '');
--> statement-breakpoint
ALTER TABLE `trend_channels` DROP COLUMN `enabled`;
--> statement-breakpoint
ALTER TABLE `trend_videos` DROP COLUMN `hidden`;
--> statement-breakpoint
-- ── новини: так само ────────────────────────────────────────────────────────
CREATE TABLE `news_follows` (
	`owner` text NOT NULL,
	`source_id` text NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`added_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `source_id`),
	FOREIGN KEY (`source_id`) REFERENCES `news_sources`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `news_follows` (`owner`, `source_id`, `enabled`, `added_at`)
SELECT
	coalesce((SELECT `id` FROM `youtube_channels` ORDER BY `added_at`, rowid LIMIT 1), ''),
	`id`, `enabled`, `added_at`
FROM `news_sources`;
--> statement-breakpoint
CREATE TABLE `news_hidden` (
	`owner` text NOT NULL,
	`story_id` text NOT NULL,
	PRIMARY KEY(`owner`, `story_id`),
	FOREIGN KEY (`story_id`) REFERENCES `news_stories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `news_hidden` (`owner`, `story_id`)
SELECT coalesce((SELECT `id` FROM `youtube_channels` ORDER BY `added_at`, rowid LIMIT 1), ''), `id`
FROM `news_stories`
WHERE `hidden` = 1;
--> statement-breakpoint
ALTER TABLE `news_sweeps` ADD `owner` text;
--> statement-breakpoint
UPDATE `news_sweeps`
SET `owner` = coalesce((SELECT `id` FROM `youtube_channels` ORDER BY `added_at`, rowid LIMIT 1), '');
--> statement-breakpoint
ALTER TABLE `news_sources` DROP COLUMN `enabled`;
--> statement-breakpoint
ALTER TABLE `news_stories` DROP COLUMN `hidden`;
