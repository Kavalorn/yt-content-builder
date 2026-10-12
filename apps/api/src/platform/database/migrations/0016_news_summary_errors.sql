-- Чим скінчилась невдала спроба «коротко».
--
-- Досі помилка жила лише в рядку стрічки, поки він на екрані: перегорнули
-- сторінку чи перезавантажили — і вже не дізнатись, що пішло не так, а
-- відкрита картка одразу кликала модель знову. Тепер остання помилка лежить
-- тут, доки наступна спроба не вдасться. Своя в кожного каналу, як і оцінка:
-- спроба йде зі стрічки конкретного каналу.
--
-- Нова таблиця, нічого наявного не чіпає. Руками, як і попередні.
CREATE TABLE `news_summary_errors` (
	`owner` text NOT NULL,
	`story_id` text NOT NULL,
	`message` text NOT NULL,
	`at` integer NOT NULL,
	PRIMARY KEY(`owner`, `story_id`),
	FOREIGN KEY (`story_id`) REFERENCES `news_stories`(`id`) ON UPDATE no action ON DELETE cascade
);
