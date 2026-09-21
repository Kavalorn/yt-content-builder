import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { db, sqlite } from "./connection";

/** Тека з міграціями поруч із зібраним кодом (`nest-cli` копіює її в `dist`). */
const FOLDER = path.join(__dirname, "migrations");

/** Таблиця, за якою видно, що база вже жила до Drizzle. */
const KNOWN_TABLE = "jobs";

/** Де Drizzle тримає список застосованого. */
const JOURNAL = "__drizzle_migrations";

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
    console.log("база вже існувала — перша міграція позначена застосованою");
  }

  migrate(db, { migrationsFolder: FOLDER });
}
