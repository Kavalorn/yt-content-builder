-- Відео-аппа одна на всі канали: `apps/video`, а в ній тека на канал —
-- `channels/<ім'я>`. Досі кожен канал мав окремий Remotion-проєкт
-- `apps/video-<ім'я>` зі своїми залежностями, і єдиний такий, що будь-коли
-- жив у базі, — `apps/video-devlogic`. Його тека переїхала в
-- `apps/video/channels/devlogic` цілком, тож шляхи в базі переїжджають за нею.
--
-- Шлях до теки записаний від кореня монорепо — і сам по собі, і в знімку каналу
-- всередині артефактів публікації. Шляхи до файлів — абсолютні, і в JSON стану,
-- артефактів і A/B-тестів їхні `\` подвоєні. Журнал подій — історія того, що
-- було, і лишається як є.
--
-- Руками, як і попередні.
UPDATE `jobs` SET `video_app` = 'apps/video/channels/devlogic' WHERE `video_app` = 'apps/video-devlogic';
--> statement-breakpoint
UPDATE `youtube_channels` SET `video_app` = 'apps/video/channels/devlogic' WHERE `video_app` = 'apps/video-devlogic';
--> statement-breakpoint
UPDATE `jobs`
SET `state_json` = replace(replace(replace(`state_json`,
  'apps\\video-devlogic\\', 'apps\\video\\channels\\devlogic\\'),
  'apps/video-devlogic/', 'apps/video/channels/devlogic/'),
  '"apps/video-devlogic"', '"apps/video/channels/devlogic"')
WHERE `state_json` LIKE '%video-devlogic%';
--> statement-breakpoint
UPDATE `job_steps`
SET `artifacts_json` = replace(replace(replace(`artifacts_json`,
  'apps\\video-devlogic\\', 'apps\\video\\channels\\devlogic\\'),
  'apps/video-devlogic/', 'apps/video/channels/devlogic/'),
  '"apps/video-devlogic"', '"apps/video/channels/devlogic"')
WHERE `artifacts_json` LIKE '%video-devlogic%';
--> statement-breakpoint
UPDATE `ab_tests`
SET `thumbs_json` = replace(replace(replace(`thumbs_json`,
  'apps\\video-devlogic\\', 'apps\\video\\channels\\devlogic\\'),
  'apps/video-devlogic/', 'apps/video/channels/devlogic/'),
  '"apps/video-devlogic"', '"apps/video/channels/devlogic"')
WHERE `thumbs_json` LIKE '%video-devlogic%';
