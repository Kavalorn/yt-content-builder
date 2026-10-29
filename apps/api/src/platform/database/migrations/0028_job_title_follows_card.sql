-- Назва задачі — та, що в картці публікації.
--
-- Досі правка назви на кроці публікації лягала лише в `state_json.publishTitle`,
-- а шапка задачі, список і календар показували робочу назву з форми створення.
-- Тепер картка, зберігаючись, міняє й `jobs.title`; тут те саме для задач,
-- де назву в картці вже правили, — здебільшого викладених, тож у списку стане
-- та назва, що стоїть на YouTube.
UPDATE jobs
SET title = trim(json_extract(state_json, '$.publishTitle'))
WHERE json_valid(state_json)
  AND trim(coalesce(json_extract(state_json, '$.publishTitle'), '')) <> ''
  AND trim(json_extract(state_json, '$.publishTitle')) <> title;
