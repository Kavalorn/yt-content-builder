import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, sql } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import type { JobNote } from "../../domain/job";
import { jobNotes } from "./schema";

/** Замітки до задачі; `shots` — шляхи картинок на диску, найдавніша перша. */
@Injectable()
export class JobNoteRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Найновіша перша: писали останнє — читають першим. */
  list(jobId: string): JobNote[] {
    return this.db
      .select()
      .from(jobNotes)
      .where(eq(jobNotes.jobId, jobId))
      .orderBy(desc(jobNotes.createdAt), desc(sql`rowid`))
      .all()
      .map(JobNoteRepository.noteOf);
  }

  add(jobId: string, text: string, shots: string[]): JobNote {
    const note: JobNote = { id: crypto.randomUUID(), text, shots, created_at: Date.now() };
    this.db
      .insert(jobNotes)
      .values({ id: note.id, jobId, text: note.text, shotsJson: JSON.stringify(note.shots), createdAt: note.created_at })
      .run();
    return note;
  }

  /** Повертає видалене: картинки лежать файлами, і їх теж треба прибрати. */
  delete(jobId: string, noteId: string): JobNote | null {
    const row = this.db
      .select()
      .from(jobNotes)
      .where(and(eq(jobNotes.jobId, jobId), eq(jobNotes.id, noteId)))
      .get();
    if (!row) return null;
    this.db.delete(jobNotes).where(eq(jobNotes.id, noteId)).run();
    return JobNoteRepository.noteOf(row);
  }

  private static noteOf(row: typeof jobNotes.$inferSelect): JobNote {
    return { id: row.id, text: row.text, shots: JSON.parse(row.shotsJson) as string[], created_at: row.createdAt };
  }
}
