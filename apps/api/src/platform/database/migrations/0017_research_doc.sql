-- Звіт дослідження, з якого робиться відео: текст файлу (Word чи PDF із Gemini
-- Deep Research), покладеного у форму нового відео. Крок «Сценарій» кладе його
-- на диск і пише текст на його фактах. Ім'я — те, під яким файл принесли.
--
-- Нові колонки, нічого наявного не чіпає: у старих задач звіту не було.
-- Руками, як і попередні.
ALTER TABLE `jobs` ADD `research_doc_name` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `jobs` ADD `research_doc_text` text DEFAULT '' NOT NULL;
