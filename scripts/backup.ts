/**
 * Копія бази — руками.
 *
 * База лишилась єдиним місцем, яке не відновлюється з вихідників: у ній задачі,
 * журнал, тренди, новини й підключення каналу. З git її прибрано (там вона
 * тягла 6.6 МБ на коміт і токен каналу всередині), тож копії тепер робляться
 * тут — і самі собою перед кожною новою міграцією.
 *
 *   bun run backup            — копія робочої бази
 *   bun run backup <шлях>     — копія вказаної
 *
 * Сервер зупиняти не треба: `VACUUM INTO` знімає узгоджену копію з бази, яка
 * зараз працює.
 */

import { Database } from "bun:sqlite";
import path from "node:path";
import { statSync } from "node:fs";
import { backupCount, backupDatabase, KEEP } from "../apps/api/src/platform/database/backup";

const ROOT = path.resolve(import.meta.dir, "..");
const dbPath =
  process.argv[2] ?? process.env.YCB_DB_PATH ?? path.join(ROOT, "yt-content-builder.sqlite");

/** Читання: копія знімається з бази, але самої бази не чіпає. */
const db = new Database(dbPath, { readonly: true });

let made: string | null;
try {
  made = backupDatabase(dbPath, (target) => db.query("VACUUM INTO ?").run(target));
} finally {
  db.close();
}

if (!made) {
  console.error(`бази немає: ${dbPath}`);
  process.exit(1);
}

const mb = (statSync(made).size / 1024 / 1024).toFixed(1);
console.log(`копія: ${path.relative(ROOT, made)} (${mb} МБ)`);
console.log(`у теці копій: ${backupCount(dbPath)} з ${KEEP}`);
