import BetterSqlite3 from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { DB_PATH } from "../config";
import * as schema from "./schema";

/**
 * Одне з'єднання з базою на весь процес.
 *
 * Їх могло б бути два — і SQLite таке переживає, — але тоді транзакція одного
 * не бачила б незакінчену транзакцію іншого, і «задача працює» в одному місці
 * розходилось би з «задача в черзі» в другому.
 *
 * Поверх цього з'єднання був іще шар: обгортка в стилі `bun:sqlite`, щоб
 * перенесений код працював без правок, поки контексти переїжджають на Drizzle.
 * Контексти переїхали — обгортки більше немає, і кожен запит тепер знає свої
 * таблиці на ім'я.
 */

export const sqlite = new BetterSqlite3(DB_PATH);

sqlite.exec("PRAGMA journal_mode = WAL");
sqlite.exec("PRAGMA foreign_keys = ON");

/** Типізовані запити: колонки й типи беруться зі схеми, а не з рядка SQL. */
export const db = drizzle(sqlite, { schema, casing: "snake_case" });
