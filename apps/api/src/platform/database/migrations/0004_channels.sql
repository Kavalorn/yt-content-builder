-- Кілька каналів замість одного.
--
-- До цієї міграції канал був один, і його ключі лежали одним записом у
-- налаштуваннях (`youtube_tokens`). Тепер каналів кілька: у кожного свій рядок,
-- а відео й аналітика пам'ятають, чиї вони.
--
-- Тодішній канал переїжджає сюди разом зі згодою — перепідключати його не
-- доведеться. Пошти його акаунта ми не знаємо (скоупу на неї тоді не питали),
-- тож вона з'явиться після найближчого перепідключення. Пошта для опису
-- (`contact_email`) лишається NULL — тобто береться з `config.json`, як і досі.
--
-- Руками, як і попередні три: знімок схеми тут ведеться лише для першої.
CREATE TABLE `youtube_channels` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`handle` text,
	`thumb` text,
	`email` text,
	`tokens_json` text,
	`problem` text,
	`contact_email` text,
	`connected_at` integer,
	`added_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `youtube_channels` (`id`, `title`, `tokens_json`, `connected_at`, `added_at`)
SELECT
	json_extract(`value`, '$.channelId'),
	coalesce(json_extract(`value`, '$.channelTitle'), json_extract(`value`, '$.channelId')),
	json_object(
		'refreshToken', json_extract(`value`, '$.refreshToken'),
		'accessToken', json_extract(`value`, '$.accessToken'),
		'expiresAt', coalesce(json_extract(`value`, '$.expiresAt'), 0),
		'scope', coalesce(json_extract(`value`, '$.scope'), '')
	),
	json_extract(`value`, '$.connectedAt'),
	coalesce(json_extract(`value`, '$.connectedAt'), CAST(strftime('%s', 'now') AS INTEGER) * 1000)
FROM `settings`
WHERE `key` = 'youtube_tokens'
	AND json_valid(`value`)
	AND json_extract(`value`, '$.refreshToken') IS NOT NULL
	AND json_extract(`value`, '$.channelId') IS NOT NULL;
--> statement-breakpoint
INSERT OR REPLACE INTO `settings` (`key`, `value`)
SELECT 'youtube_active_channel', `id` FROM `youtube_channels` LIMIT 1;
--> statement-breakpoint
-- Старий запис прибирається лише тоді, коли переїхав: згода без каналу (така
-- буває, якщо назву каналу тоді не вдалося прочитати) лишається як була.
DELETE FROM `settings`
WHERE `key` = 'youtube_tokens' AND EXISTS (SELECT 1 FROM `youtube_channels`);
--> statement-breakpoint
-- Усі наявні відео робились для єдиного тодішнього каналу.
ALTER TABLE `jobs` ADD `channel_id` text;
--> statement-breakpoint
UPDATE `jobs` SET `channel_id` = (SELECT `id` FROM `youtube_channels` LIMIT 1);
--> statement-breakpoint
-- Аналітика: відео отримують канал колонкою — таблицю не перебудовуємо, бо на
-- неї посилається історія відео, і перебудова стерла б її каскадом.
ALTER TABLE `channel_videos` ADD `channel_id` text;
--> statement-breakpoint
UPDATE `channel_videos` SET `channel_id` = (SELECT `id` FROM `youtube_channels` LIMIT 1);
--> statement-breakpoint
CREATE INDEX `channel_videos_channel_idx` ON `channel_videos` (`channel_id`, `published_at`);
--> statement-breakpoint
-- Підсумки каналу за день: ключем тепер пара «канал, день», а первинний ключ у
-- SQLite не міняється — лише перебудовою. На цю таблицю ніхто не посилається,
-- тож перебудова тут безпечна.
CREATE TABLE `channel_days_new` (
	`channel_id` text NOT NULL,
	`day` text NOT NULL,
	`ts` integer NOT NULL,
	`subs` integer,
	`views` integer DEFAULT 0 NOT NULL,
	`video_count` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`channel_id`, `day`)
);
--> statement-breakpoint
INSERT INTO `channel_days_new` (`channel_id`, `day`, `ts`, `subs`, `views`, `video_count`)
SELECT (SELECT `id` FROM `youtube_channels` LIMIT 1), `day`, `ts`, `subs`, `views`, `video_count`
FROM `channel_days`
WHERE EXISTS (SELECT 1 FROM `youtube_channels`);
--> statement-breakpoint
DROP TABLE `channel_days`;
--> statement-breakpoint
ALTER TABLE `channel_days_new` RENAME TO `channel_days`;
