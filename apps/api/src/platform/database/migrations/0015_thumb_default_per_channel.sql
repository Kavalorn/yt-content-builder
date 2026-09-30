-- Шаблон мініатюри за замовчуванням тепер у кожного каналу свій: у різних
-- каналів різний вигляд мініатюр. Досі він був один на всіх — ключ
-- `thumb.defaultTemplate` із id шаблону. Тепер `thumb.defaultTemplates` —
-- канал → id шаблону.
--
-- Той спільний дістається лише каналам, що вже ним малювали, — у яких є
-- задачі, — або єдиному каналу. Решта починає без типового: шаблон сусіда
-- їм не підходить, а мовчки намальований ним кадр — це платні кадри не того
-- вигляду. Ключ `""` — для роботи без каналу взагалі.
--
-- Руками, як і попередні.
INSERT OR REPLACE INTO `settings` (`key`, `value`)
SELECT 'thumb.defaultTemplates', json_group_object(`channels`.`id`, `legacy`.`value`)
FROM (
    SELECT `id` FROM `youtube_channels`
    WHERE `id` IN (SELECT `channel_id` FROM `jobs`) OR (SELECT count(*) FROM `youtube_channels`) = 1
    UNION SELECT ''
  ) AS `channels`,
  (SELECT `value` FROM `settings` WHERE `key` = 'thumb.defaultTemplate' AND `value` <> '') AS `legacy`;
--> statement-breakpoint
DELETE FROM `settings` WHERE `key` = 'thumb.defaultTemplate';
