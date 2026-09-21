/**
 * Наскрізні налаштування — ключ і значення.
 *
 * Тут живе все, що правиться з інтерфейсу, а не в конфігу: доробляти після
 * ліміту чи ні, писати мову моделі в журнал, токени каналу, відібрані
 * підкладки. Читають їх різні контексти, а зберігає — цей.
 */
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("settings", {
	key: text().primaryKey(),
	value: text().notNull(),
});
