import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { db, sqlite } from "./connection";
import { backupDatabase } from "./backup";
import { DB_PATH } from "../config";
import { logger } from "../logging";

/** Тека з міграціями поруч із зібраним кодом (`nest-cli` копіює її в `dist`). */
const FOLDER = path.join(__dirname, "migrations");

/** Таблиця, за якою видно, що база вже жила до Drizzle. */
const KNOWN_TABLE = "jobs";

/** Де Drizzle тримає список застосованого. */
const JOURNAL = "__drizzle_migrations";

/**
 * Міграції, яких ця база ще не бачила.
 *
 * Питання одне: чи зміниться зараз схема робочої бази. Якщо так — перед цим
 * знімається копія, бо міграція не відкочується назад, а база в один примірник.
 */
function pending(files: { hash: string }[]): number {
  if (!has(JOURNAL)) return files.length;
  const applied = new Set(
    sqlite.prepare(`SELECT hash FROM ${JOURNAL}`).all().map((row) => (row as { hash: string }).hash),
  );
  return files.filter((file) => !applied.has(file.hash)).length;
}

function has(table: string): boolean {
  const row = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(table);
  return row !== undefined;
}

/**
 * Привести базу до схеми.
 *
 * Перша міграція — знімок бази, яка вже працювала: у ній `CREATE TABLE` на все
 * господарство. На чистій машині вона його й створює. На робочій базі виконати
 * її не можна — таблиці є, — тому там вона лише позначається застосованою.
 * Далі обидві бази однакові, і кожна наступна міграція їде звичайним шляхом.
 */
export function runMigrations(): void {
  const journal = readMigrationFiles({ migrationsFolder: FOLDER });
  const baseline = journal[0];

  // Копія — лише коли є що міняти. На чистій базі копіювати нічого, а на
  // робочій зайва копія щозапуску з'їла б диск і сховала б потрібну.
  if (has(KNOWN_TABLE) && pending(journal) > 0) {
    const made = backupDatabase(DB_PATH, (target) =>
      sqlite.prepare("VACUUM INTO ?").run(target),
    );
    if (made) logger.log(`перед міграцією знято копію: ${made}`, "Database");
  }

  if (baseline && has(KNOWN_TABLE) && !has(JOURNAL)) {
    sqlite.exec(
      `CREATE TABLE IF NOT EXISTS ${JOURNAL} (
        id SERIAL PRIMARY KEY,
        hash text NOT NULL,
        created_at numeric
      )`,
    );
    sqlite
      .prepare(`INSERT INTO ${JOURNAL} (hash, created_at) VALUES (?, ?)`)
      .run(baseline.hash, baseline.folderMillis);
    logger.log("база вже існувала — перша міграція позначена застосованою", "Database");
  }

  migrate(db, { migrationsFolder: FOLDER });
}
