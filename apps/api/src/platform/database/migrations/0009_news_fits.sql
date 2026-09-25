-- Наскільки новина пасує тематиці нашого каналу.
--
-- Оцінку 0–10 з причиною модель дає разом із коротким змістом. Зміст спільний
-- для всіх каналів (`news_summaries`), а оцінка — у кожного своя: та сама
-- стаття буває готовою темою для одного каналу й чужою для другого. `profile`
-- — назва й ніша каналу, з якими оцінено: переписана ніша робить оцінку
-- застарілою.
--
-- Нова таблиця, нічого наявного не чіпає. Руками, як і попередні.
CREATE TABLE `news_fits` (
	`owner` text NOT NULL,
	`story_id` text NOT NULL,
	`score` integer NOT NULL,
	`why` text NOT NULL,
	`profile` text NOT NULL,
	`model` text NOT NULL,
	`model_title` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`owner`, `story_id`),
	FOREIGN KEY (`story_id`) REFERENCES `news_stories`(`id`) ON UPDATE no action ON DELETE cascade
);
