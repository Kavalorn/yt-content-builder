-- A/B-тести назви й мініатюри.
--
-- Сам тест іде в YouTube Studio, і API про нього не знає нічого: ні запустити,
-- ні прочитати підсумок. Тут лежить набір, з яким його запускали, — до трьох
-- мініатюр і назв, — і те, що з нього лишилось на відео після тесту.
--
-- Нова таблиця, нічого наявного не чіпає. Руками, як і попередні: знімок схеми
-- тут ведеться лише для першої.
CREATE TABLE `ab_tests` (
	`video_id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`channel_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`thumbs_json` text NOT NULL,
	`titles_json` text NOT NULL,
	`launched_at` integer,
	`checked_at` integer,
	`problem` text,
	`decided_at` integer,
	`kept_thumb` integer,
	`kept_title` integer
);
--> statement-breakpoint
CREATE INDEX `ab_tests_job_idx` ON `ab_tests` (`job_id`);
