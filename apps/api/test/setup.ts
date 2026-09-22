import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, vi } from "vitest";
import { FROZEN } from "./frozen";

/**
 * Підготовка, яка мусить статись до першого імпорту застосунку.
 *
 * `platform/config.ts` читає `YCB_DB_PATH` один раз — під час завантаження, — а
 * `database/connection.ts` тоді ж і відкриває файл. Тож виставити змінну
 * всередині тесту вже пізно: на той момент модулі дивляться в робочу базу.
 * Одного разу так і сталось — фікстура лягла в неї.
 *
 * Звідси цей файл: vitest виконує його перед тим, як завантажити тест, і кожен
 * файл тестів дістає власну порожню базу в тимчасовій теці.
 */

const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-test-"));

process.env.YCB_DB_PATH = path.join(dir, "test.sqlite");
process.env.YCB_NO_WORKERS = "1";
// Ключі провайдерів — теж у тимчасову теку: тест, який заводить ключ, не має
// права переписати робочий `.secrets/providers.json`.
process.env.YCB_SECRETS_DIR = path.join(dir, "secrets");
// Каталог моделей — зі знімка pi, без походу в OpenRouter: інакше договір API
// перезнімався б щоразу, коли чужий каталог поповнять новою моделлю.
process.env.YCB_NO_LIVE_CATALOG = "1";

vi.useFakeTimers({ toFake: ["Date"], now: FROZEN });

afterAll(() => {
  vi.useRealTimers();
  // Прибирання — за можливості. Тест, який лише згадав модуль із базою, лишає
  // з'єднання відкритим, а Windows не дає видалити файл, який хтось тримає.
  // Це тимчасова тека операційної системи: вона переживе, ми — теж.
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    /* лишиться в %TEMP% до прибирання системою */
  }
});
