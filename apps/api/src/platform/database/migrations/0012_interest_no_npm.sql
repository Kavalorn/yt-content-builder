-- npm прибрано з джерел інтересу до тем: лишились Вікіпедія й Hacker News.
--
-- Разом із джерелом ідуть ключ пакета в темі й уже прочитані ряди завантажень.
-- `0011` лишається як була: робоча база її вже пройшла, а змінена застосована
-- міграція розійшлася б зі своїм відбитком у журналі.
--
-- Руками, як і попередні.
DELETE FROM `interest_points` WHERE `source` = 'npm';
--> statement-breakpoint
DELETE FROM `interest_series` WHERE `source` = 'npm';
--> statement-breakpoint
ALTER TABLE `interest_topics` DROP COLUMN `npm`;
