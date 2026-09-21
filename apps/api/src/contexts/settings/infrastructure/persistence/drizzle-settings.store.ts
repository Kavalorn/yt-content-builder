import { eq, sql } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import { settings } from "./schema";
import type { SettingsStore } from "../../domain/ports/settings-store.port";

/**
 * Налаштування в таблиці `settings`.
 *
 * Запис — це upsert: ключ або з'являється, або оновлюється. Окремого «чи є
 * такий ключ» немає навмисно — воно породжувало б гонку між перевіркою та
 * записом, хай і в однопотоковому процесі.
 */
export class DrizzleSettingsStore implements SettingsStore {
  get(key: string): string | null {
    const row = db
      .select({ value: settings.value })
      .from(settings)
      .where(eq(settings.key, key))
      .get();
    return row?.value ?? null;
  }

  set(key: string, value: string): void {
    db.insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value` } })
      .run();
  }
}
