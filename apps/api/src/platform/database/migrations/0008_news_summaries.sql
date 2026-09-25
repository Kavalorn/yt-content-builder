-- Короткий зміст новин.
--
-- Складається моделлю на прохання — кнопкою біля новини — і лежить тут, щоб
-- удруге та сама кнопка показувала готове, а не кликала модель знову. Іде
-- разом із новиною, коли стрічка її прибирає.
--
-- Нова таблиця, нічого наявного не чіпає. Руками, як і попередні: знімок схеми
-- тут ведеться лише для першої.
CREATE TABLE `news_summaries` (
	`story_id` text PRIMARY KEY NOT NULL,
	`text` text NOT NULL,
	`basis` text NOT NULL,
	`source_url` text NOT NULL,
	`provider` text NOT NULL,
	`model` text NOT NULL,
	`model_title` text NOT NULL,
	`cost_usd` real DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`story_id`) REFERENCES `news_stories`(`id`) ON UPDATE no action ON DELETE cascade
);
