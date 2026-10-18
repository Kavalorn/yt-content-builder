-- Підписки на Головній: «повідомляти про нове» на людині чи джерелі.
--
-- `notify_since` — коли дзвіночок увімкнули; `null` — вимкнений. Новим
-- вважається лише те, що ми вперше побачили після цієї миті: увімкнути
-- дзвіночок не означає завалити Головну всім, що вже лежить у базі.
--
-- `*_read` — що з принесеного вже позначене прочитаним. Ідуть разом із постом
-- чи матеріалом: старе однаково прибирає обхід, і позначки до нього зайві.
--
-- Нові колонки й таблиці, нічого наявного не чіпають. Руками, як і попередні.
ALTER TABLE `people_follows` ADD `notify_since` integer;
--> statement-breakpoint
ALTER TABLE `news_follows` ADD `notify_since` integer;
--> statement-breakpoint
CREATE TABLE `people_read` (
	`owner` text NOT NULL,
	`post_id` text NOT NULL,
	`at` integer NOT NULL,
	PRIMARY KEY(`owner`, `post_id`),
	FOREIGN KEY (`post_id`) REFERENCES `people_posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `news_read` (
	`owner` text NOT NULL,
	`story_id` text NOT NULL,
	`at` integer NOT NULL,
	PRIMARY KEY(`owner`, `story_id`),
	FOREIGN KEY (`story_id`) REFERENCES `news_stories`(`id`) ON UPDATE no action ON DELETE cascade
);
