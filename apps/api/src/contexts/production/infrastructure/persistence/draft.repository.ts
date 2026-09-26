import { Inject, Injectable } from "@nestjs/common";
import { desc, eq, sql } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import type { Draft, DraftRow } from "../../domain/job";
import { drafts } from "./schema";

export type DraftInput = { id?: string | null; title: string; hint: string; body: unknown };

/** Чернетки форми нового відео. */
@Injectable()
export class DraftRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Без тіла: текст озвучки важить більше за все інше разом. */
  list(): DraftRow[] {
    return this.db
      .select({ id: drafts.id, title: drafts.title, hint: drafts.hint, created_at: drafts.createdAt, updated_at: drafts.updatedAt })
      .from(drafts)
      .orderBy(desc(drafts.updatedAt))
      .all();
  }

  get(id: string): Draft | null {
    const row = this.db.select().from(drafts).where(eq(drafts.id, id)).get();
    return row
      ? { id: row.id, title: row.title, hint: row.hint, body_json: row.bodyJson, created_at: row.createdAt, updated_at: row.updatedAt }
      : null;
  }

  /** Той самий `id` — та сама чернетка; зниклий чи порожній — нова. */
  save(input: DraftInput): Draft {
    const ts = Date.now();
    const id = input.id && this.get(input.id) ? input.id : crypto.randomUUID();
    this.db
      .insert(drafts)
      .values({ id, title: input.title, hint: input.hint, bodyJson: JSON.stringify(input.body), createdAt: ts, updatedAt: ts })
      .onConflictDoUpdate({
        target: drafts.id,
        set: {
          title: sql`excluded.title`,
          hint: sql`excluded.hint`,
          bodyJson: sql`excluded.body_json`,
          updatedAt: sql`excluded.updated_at`,
        },
      })
      .run();
    return this.get(id)!;
  }

  /** `false` — чернетку вже прибрали в іншій вкладці. */
  delete(id: string): boolean {
    return this.db.delete(drafts).where(eq(drafts.id, id)).run().changes > 0;
  }
}
