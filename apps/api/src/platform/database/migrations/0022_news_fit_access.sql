-- Доступність новини — третя оцінка з того самого виклику: чи можна те, про
-- що новина, спробувати руками вже сьогодні. `access` — `now`, `announced`,
-- `rumor` чи `none`; `access_how` — де взяти або що заважає. `null` — оцінка
-- зроблена ще до доступності: кнопка дорахує її коротким викликом.
--
-- Нові колонки, нічого наявного не чіпають. Руками, як і попередні.
ALTER TABLE `news_fits` ADD `access` text;
--> statement-breakpoint
ALTER TABLE `news_fits` ADD `access_how` text;
