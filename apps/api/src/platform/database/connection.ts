import path from "node:path";
import BetterSqlite3 from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { Database } from "../sqlite";
import { DB_PATH } from "../config";
import * as schema from "./schema";

/**
 * Одне з'єднання з базою на весь процес.
 *
 * Їх могло б бути два — своє в Drizzle і своє в перенесеному коді, — і SQLite
 * таке переживає. Але тоді транзакція одного з'єднання не бачила б незакінчену
 * транзакцію іншого, і «задача працює» в одному місці могло б розійтися з
 * «задача в черзі» в другому. Тому з'єднання тут одне, а поверх нього два
 * способи питати: репозиторії контекстів — через Drizzle, ще не переїханий
 * код — через обгортку в стилі `bun:sqlite`.
 */

export const sqlite = new BetterSqlite3(DB_PATH);

sqlite.exec("PRAGMA journal_mode = WAL");
sqlite.exec("PRAGMA foreign_keys = ON");

/** Типізовані запити для репозиторіїв контекстів. */
export const db = drizzle(sqlite, { schema, casing: "snake_case" });

/** Той самий файл очима перенесеного коду: `query().get/all/run`. */
export const legacyDb = new Database(sqlite);
