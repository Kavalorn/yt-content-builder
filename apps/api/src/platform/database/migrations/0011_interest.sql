-- Інтерес до теми з часом — свій «Google Trends» із відкритих джерел.
--
-- Тема — у кожного нашого каналу своя (`interest_topics`), а ряд чисел — один
-- на всіх: перегляди статті Вікіпедії чи завантаження пакета npm однакові, хоч
-- би хто про них питав. Тому ряд ключується джерелом і ключем (`interest_series`),
-- а не темою, і дві теми про одну статтю читають його один раз.
--
-- Точка — на кожну добу, яку джерело знає, і нуль теж. Доби без точки невідомі:
-- npm буває пропускає дні, і прочитаний як нуль пропуск провалював би тиждень.
-- `from_day` і `to_day` — що вже прочитано, звідки дочитувати. День — номер
-- доби від 1970-01-01 за UTC.
--
-- Нові таблиці, нічого наявного не чіпають. Руками, як і попередні.
CREATE TABLE `interest_topics` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`owner` text NOT NULL,
	`title` text NOT NULL,
	`wiki` text,
	`npm` text,
	`added_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `interest_topics_owner_idx` ON `interest_topics` (`owner`);
--> statement-breakpoint
CREATE TABLE `interest_series` (
	`source` text NOT NULL,
	`key` text NOT NULL,
	`from_day` integer,
	`to_day` integer,
	`checked_at` integer,
	`error` text,
	PRIMARY KEY(`source`, `key`)
);
--> statement-breakpoint
CREATE TABLE `interest_points` (
	`source` text NOT NULL,
	`key` text NOT NULL,
	`day` integer NOT NULL,
	`value` real NOT NULL,
	PRIMARY KEY(`source`, `key`, `day`)
);
