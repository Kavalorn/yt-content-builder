-- Короткий зміст поста людини й оцінка під канал — кнопкою «коротко», як у
-- новин. Таблиці новин (`news_summaries`, `news_fits`, `news_summary_errors`)
-- прив'язані до `news_stories`, тож у постів — свої, з тими самими колонками.
--
-- Зміст спільний для всіх каналів і пам'ятає текст поста, з якого складений
-- (`source`): відредагований пост — уже інший текст, кнопка складе новий.
-- Оцінка й невдала спроба — свої в кожного каналу. Усе йде разом із постом.
--
-- Нові таблиці, нічого наявного не чіпають. Руками, як і попередні.
CREATE TABLE `people_summaries` (
	`post_id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`text` text NOT NULL,
	`source_url` text NOT NULL,
	`provider` text NOT NULL,
	`model` text NOT NULL,
	`model_title` text NOT NULL,
	`cost_usd` real DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `people_posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `people_fits` (
	`owner` text NOT NULL,
	`post_id` text NOT NULL,
	`score` integer NOT NULL,
	`why` text NOT NULL,
	`viral` integer,
	`viral_why` text,
	`access` text,
	`access_how` text,
	`profile` text NOT NULL,
	`model` text NOT NULL,
	`model_title` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `post_id`),
	FOREIGN KEY (`post_id`) REFERENCES `people_posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `people_summary_errors` (
	`owner` text NOT NULL,
	`post_id` text NOT NULL,
	`message` text NOT NULL,
	`at` integer NOT NULL,
	PRIMARY KEY(`owner`, `post_id`),
	FOREIGN KEY (`post_id`) REFERENCES `people_posts`(`id`) ON UPDATE no action ON DELETE cascade
);
