import { desc, inArray, lt, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { telegramSent } from "./schema";

/** Пам'ять доставки: які події вже пішли в чат. */
@Injectable()
export class TelegramSentRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Котрі з ключів уже відправлені. */
  sent(keys: string[]): Set<string> {
    if (keys.length === 0) return new Set();
    const known = new Set<string>();
    // SQLite має межу на кількість параметрів — читаємо шматками.
    for (let i = 0; i < keys.length; i += 500) {
      for (const row of this.db
        .select({ key: telegramSent.key })
        .from(telegramSent)
        .where(inArray(telegramSent.key, keys.slice(i, i + 500)))
        .all()) {
        known.add(row.key);
      }
    }
    return known;
  }

  mark(key: string, at: number = Date.now()) {
    this.db.insert(telegramSent).values({ key, at }).onConflictDoNothing().run();
  }

  stats(): { count: number; lastAt: number | null } {
    const count = this.db.select({ n: sql<number>`count(*)` }).from(telegramSent).get()?.n ?? 0;
    const last = this.db.select({ at: telegramSent.at }).from(telegramSent).orderBy(desc(telegramSent.at)).limit(1).get();
    return { count, lastAt: last?.at ?? null };
  }

  prune(before: number) {
    this.db.delete(telegramSent).where(lt(telegramSent.at, before)).run();
  }
}
