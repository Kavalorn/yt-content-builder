-- Часові ряди Hacker News: як кожна нова історія набирає бали з першої хвилини.
--
-- `hn_items` — історія: останній відомий стан, найвище місце, коли потрапила на
-- головну, автор і підсумок на 48-й годині. `hn_samples` — заміри, лише коли щось
-- змінилось. `hn_ticks` — журнал обходів: без нього не відрізнити «бали стояли»
-- від «сервер не працював».
--
-- Нові таблиці, нічого наявного не чіпають. Руками, як і попередні.
CREATE TABLE `hn_items` (
	`id` integer PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`url` text,
	`author` text NOT NULL,
	`kind` text NOT NULL,
	`created_at` integer NOT NULL,
	`first_seen` integer NOT NULL,
	`seen_at` integer NOT NULL,
	`score` integer DEFAULT 0 NOT NULL,
	`comments` integer DEFAULT 0 NOT NULL,
	`rank` integer,
	`best_rank` integer,
	`front_at` integer,
	`author_karma` integer,
	`author_since` integer,
	`author_checked` integer,
	`final_score` integer,
	`final_comments` integer,
	`final_at` integer,
	`thinned` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `hn_items_created_idx` ON `hn_items` (`created_at`);
--> statement-breakpoint
CREATE TABLE `hn_samples` (
	`item_id` integer NOT NULL,
	`at` integer NOT NULL,
	`score` integer NOT NULL,
	`comments` integer NOT NULL,
	`rank` integer,
	PRIMARY KEY(`item_id`, `at`),
	FOREIGN KEY (`item_id`) REFERENCES `hn_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `hn_ticks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`at` integer NOT NULL,
	`kind` text NOT NULL,
	`created_from` integer NOT NULL,
	`created_to` integer NOT NULL,
	`min_score` integer DEFAULT 0 NOT NULL,
	`items` integer DEFAULT 0 NOT NULL,
	`ranked` integer DEFAULT 1 NOT NULL,
	`error` text
);
--> statement-breakpoint
CREATE INDEX `hn_ticks_at_idx` ON `hn_ticks` (`at`);
