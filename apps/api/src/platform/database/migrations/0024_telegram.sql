-- Сповіщення в Telegram: що вже пішло в чат, щоб не слати двічі.
--
-- Ключ — подія (`post:<канал>:<id>`, `story:<канал>:<id>`,
-- `job:<задача>:<крок>:<коли став чекати>`), `at` — коли відправлено. Старе
-- прибирає сама доставка. Токен і чат — не тут, а в `.secrets/telegram.json`.
--
-- Нова таблиця, нічого наявного не чіпає. Руками, як і попередні.
CREATE TABLE `telegram_sent` (
	`key` text PRIMARY KEY NOT NULL,
	`at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `telegram_sent_at_idx` ON `telegram_sent` (`at`);
