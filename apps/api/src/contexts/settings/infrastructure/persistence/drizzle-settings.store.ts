import { Inject, Injectable } from "@nestjs/common";
import { eq, sql } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { settings } from "./schema";
import { SettingsStore } from "../../domain/ports/settings-store.port";

/**
 * Налаштування в таблиці `settings`.
 *
 * Запис — це upsert: ключ або з'являється, або оновлюється. Окремого «чи є
 * такий ключ» немає навмисно — воно породжувало б гонку між перевіркою та
 * записом, хай і в однопотоковому процесі.
 */
@Injectable()
export class DrizzleSettingsStore implements SettingsStore {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  get(key: string): string | null {
    const row = this.db
      .select({ value: settings.value })
      .from(settings)
      .where(eq(settings.key, key))
      .get();
    return row?.value ?? null;
  }

  set(key: string, value: string): void {
    this.db
      .insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value` } })
      .run();
  }
}
