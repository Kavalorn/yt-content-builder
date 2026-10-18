-- Переклад поста українською — складений моделлю на прохання.
--
-- Спільний для всіх наших каналів, як і сам пост, і йде разом із ним.
-- `source` — текст поста, з якого перекладали: пост на X можна відредагувати,
-- і тоді старий переклад уже не про те — кнопка складе новий.
--
-- Нова таблиця, нічого наявного не чіпає. Руками, як і попередні.
CREATE TABLE `people_translations` (
	`post_id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`text` text NOT NULL,
	`quote` text,
	`provider` text NOT NULL,
	`model` text NOT NULL,
	`model_title` text NOT NULL,
	`cost_usd` real DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `people_posts`(`id`) ON UPDATE no action ON DELETE cascade
);
