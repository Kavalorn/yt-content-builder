import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, isNotNull, ne, or, sql } from "drizzle-orm";
import { STEP_KEYS, type StepKey, type StepMode } from "../../../../platform/config";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import type {
  Job,
  JobState,
  JobStatus,
  MusicMode,
  ProfileOverrides,
  ScriptMode,
  SessionPhase,
  ThumbMode,
} from "../../domain/job";
import type { Reference } from "../../domain/refs";
import { jobSteps, jobs } from "./schema";

export type NewJob = {
  id: string;
  title: string;
  description: string;
  targetSec: number;
  voice: string;
  musicMode: MusicMode;
  musicTrack: string | null;
  /** Наперед відібрані треки: крок вибере з них сам, замість питати. */
  musicPool?: string[];
  musicDurationSec: number | null;
  /** Порожньо — модель пише з пам'яті. */
  refs?: Reference[];
  scriptMode?: ScriptMode;
  /** Потрібен лише в ручному режимі. */
  scriptText?: string;
  /** Звіт дослідження; у ручному режимі не потрібен. */
  researchDoc?: { name: string; text: string } | null;
  thumbMode?: ThumbMode;
  modes: Record<StepKey, StepMode>;
  profiles?: ProfileOverrides;
  channelId?: string | null;
  /** Порожньо — тека з конфігу. */
  videoApp?: string | null;
};

export type JobPatch = Partial<
  Pick<
    Job,
    | "title"
    | "slug"
    | "composition_id"
    | "music_mode"
    | "music_track"
    | "music_duration_sec"
    | "thumb_mode"
    | "script_session_id"
    | "scenes_session_id"
    | "channel_id"
    | "video_app"
  >
>;

/** Закритий список: зайве поле з кроку не поїде в `UPDATE` як є. */
const PATCHABLE = {
  title: "title",
  slug: "slug",
  composition_id: "compositionId",
  music_mode: "musicMode",
  music_track: "musicTrack",
  music_duration_sec: "musicDurationSec",
  thumb_mode: "thumbMode",
  script_session_id: "scriptSessionId",
  scenes_session_id: "scenesSessionId",
  channel_id: "channelId",
  video_app: "videoApp",
} as const;

const SESSION_COLUMN = { script: jobs.scriptSessionId, scenes: jobs.scenesSessionId } as const;

export type TrackUse = { total: number; active: number };
export type VoiceUse = TrackUse;

/**
 * Задачі. Прогін триває години, тож стан кроків живе в базі, артефакти — на
 * диску. Імена полів `Job` — ті самі, що в базі: вони їдуть у відповідь як є.
 */
@Injectable()
export class JobRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  create(input: NewJob): Job {
    const ts = Date.now();
    this.db.transaction((tx) => {
      tx.insert(jobs)
        .values({
          id: input.id,
          title: input.title,
          description: input.description,
          targetSec: input.targetSec,
          voice: input.voice,
          musicMode: input.musicMode,
          musicTrack: input.musicTrack,
          musicPoolJson: JSON.stringify(input.musicPool ?? []),
          musicDurationSec: input.musicDurationSec,
          refsJson: JSON.stringify(input.refs ?? []),
          scriptMode: input.scriptMode ?? "write",
          scriptText: input.scriptText ?? "",
          researchDocName: input.researchDoc?.name ?? "",
          researchDocText: input.researchDoc?.text ?? "",
          thumbMode: input.thumbMode ?? "model",
          profilesJson: JSON.stringify(input.profiles ?? {}),
          channelId: input.channelId ?? null,
          videoApp: input.videoApp ?? null,
          costUsd: 0,
          createdAt: ts,
          updatedAt: ts,
        })
        .run();
      STEP_KEYS.forEach((key, idx) => {
        tx.insert(jobSteps).values({ jobId: input.id, key, idx, mode: input.modes[key] ?? "auto" }).run();
      });
    });
    return this.get(input.id)!;
  }

  get(id: string): Job | null {
    const row = this.db.select().from(jobs).where(eq(jobs.id, id)).get();
    return row ? JobRepository.toJob(row) : null;
  }

  list(): Job[] {
    return this.db.select().from(jobs).orderBy(desc(jobs.createdAt)).all().map(JobRepository.toJob);
  }

  /** Лише задачі без каналу: заведену для іншого каналу переписати — відправити відео не туди. */
  adoptUnbound(channelId: string): number {
    return this.db.update(jobs).set({ channelId }).where(sql`${jobs.channelId} IS NULL`).run().changes;
  }

  /** Ключ `null` — задачі без каналу. */
  perChannel(): Map<string | null, number> {
    const rows = this.db
      .select({ channel: jobs.channelId, n: sql<number>`count(*)` })
      .from(jobs)
      .groupBy(jobs.channelId)
      .all();
    return new Map(rows.map((r) => [r.channel, r.n]));
  }

  setStatus(id: string, status: JobStatus, error?: string | null): void {
    this.db.update(jobs).set({ status, error: error ?? null, updatedAt: Date.now() }).where(eq(jobs.id, id)).run();
  }

  state(id: string): JobState {
    const row = this.db.select({ stateJson: jobs.stateJson }).from(jobs).where(eq(jobs.id, id)).get();
    return row ? (JSON.parse(row.stateJson) as JobState) : {};
  }

  /** Часткове злиття — кроки дописують свої поля, не знаючи про чужі. */
  patchState(id: string, patch: JobState): JobState {
    const merged = { ...this.state(id), ...patch };
    this.db.update(jobs).set({ stateJson: JSON.stringify(merged), updatedAt: Date.now() }).where(eq(jobs.id, id)).run();
    return merged;
  }

  patch(id: string, patch: JobPatch): void {
    const keys = Object.keys(patch) as (keyof JobPatch)[];
    if (keys.length === 0) return;
    const set: Partial<typeof jobs.$inferInsert> = { updatedAt: Date.now() };
    for (const key of keys) Object.assign(set, { [PATCHABLE[key]]: patch[key] });
    this.db.update(jobs).set(set).where(eq(jobs.id, id)).run();
  }

  addCost(id: string, stepKey: StepKey, usd: number): void {
    if (!usd) return;
    this.db.transaction((tx) => {
      tx.update(jobs)
        .set({ costUsd: sql`${jobs.costUsd} + ${usd}`, updatedAt: Date.now() })
        .where(eq(jobs.id, id))
        .run();
      tx.update(jobSteps)
        .set({ costUsd: sql`${jobSteps.costUsd} + ${usd}` })
        .where(and(eq(jobSteps.jobId, id), eq(jobSteps.key, stepKey)))
        .run();
    });
  }

  delete(id: string): void {
    this.db.delete(jobs).where(eq(jobs.id, id)).run();
  }

  /** Каталог підкладок спільний: трек однієї задачі могла обрати й інша. */
  trackUsedByOthers(jobId: string, trackPath: string): boolean {
    const row = this.db
      .select({ n: sql<number>`count(*)` })
      .from(jobs)
      .where(and(ne(jobs.id, jobId), eq(jobs.musicTrack, trackPath)))
      .get();
    return (row?.n ?? 0) > 0;
  }

  /** За шляхом у нижньому регістрі: скільки задач і скільки з них живих. */
  trackUsage(): Map<string, TrackUse> {
    const rows = this.db
      .select({
        track: jobs.musicTrack,
        total: sql<number>`count(*)`,
        active: sql<number>`sum(${jobs.status} IN ('pending', 'running', 'waiting'))`,
      })
      .from(jobs)
      .where(isNotNull(jobs.musicTrack))
      .groupBy(jobs.musicTrack)
      .all();
    return new Map(rows.map((r) => [String(r.track).toLowerCase(), { total: r.total, active: r.active }]));
  }

  voiceUsage(): Map<string, VoiceUse> {
    const rows = this.db
      .select({
        voice: jobs.voice,
        total: sql<number>`count(*)`,
        active: sql<number>`sum(${jobs.status} IN ('pending', 'running', 'waiting'))`,
      })
      .from(jobs)
      .groupBy(jobs.voice)
      .all();
    return new Map(rows.map((r) => [r.voice.toLowerCase(), { total: r.total, active: r.active }]));
  }

  /**
   * Як і в `voiceUsage`, без огляду на регістр: тека голосу на Windows його теж не
   * розрізняє. Порівнюємо в JS — `lower()` у SQLite кирилиці не знає.
   */
  retargetVoice(oldName: string, newName: string): void {
    const key = oldName.toLowerCase();
    this.db.transaction((tx) => {
      const names = tx.selectDistinct({ voice: jobs.voice }).from(jobs).all();
      for (const { voice } of names.filter((r) => r.voice.toLowerCase() === key)) {
        tx.update(jobs).set({ voice: newName, updatedAt: Date.now() }).where(eq(jobs.voice, voice)).run();
      }
    });
  }

  /**
   * Шлях треку лежить у трьох місцях: обраний трек, стан і пул. У JSON слеші
   * екрановані, тож LIKE марний — задач десятки, дешевше перебрати.
   */
  retargetTrack(oldPath: string, newPath: string): void {
    this.db.transaction((tx) => {
      tx.update(jobs).set({ musicTrack: newPath, updatedAt: Date.now() }).where(eq(jobs.musicTrack, oldPath)).run();

      const rows = tx.select({ id: jobs.id, stateJson: jobs.stateJson, poolJson: jobs.musicPoolJson }).from(jobs).all();
      for (const row of rows) {
        const state = JSON.parse(row.stateJson) as JobState;
        if (state.musicWav === oldPath) state.musicWav = newPath;
        tx.update(jobs)
          .set({
            stateJson: JSON.stringify(state),
            musicPoolJson: JSON.stringify(JobRepository.retargetPool(row.poolJson, oldPath, newPath)),
          })
          .where(eq(jobs.id, row.id))
          .run();
      }
    });
  }

  profileOverrides(jobId: string): ProfileOverrides {
    const row = this.db.select({ profilesJson: jobs.profilesJson }).from(jobs).where(eq(jobs.id, jobId)).get();
    if (!row) return {};
    try {
      return JSON.parse(row.profilesJson) as ProfileOverrides;
    } catch {
      return {};
    }
  }

  writeProfileOverrides(jobId: string, overrides: ProfileOverrides): void {
    this.db
      .update(jobs)
      .set({ profilesJson: JSON.stringify(overrides), updatedAt: Date.now() })
      .where(eq(jobs.id, jobId))
      .run();
  }

  /**
   * Свіжа сесія на кожен виклик фази — id пишемо ДО виклику: падіння процесу
   * не має лишити на диску розмову, про яку ми не знаємо.
   */
  openSession(jobId: string, phase: SessionPhase): string {
    const id = crypto.randomUUID();
    const column = phase === "script" ? "scriptSessionId" : "scenesSessionId";
    this.db.update(jobs).set({ [column]: id, updatedAt: Date.now() }).where(eq(jobs.id, jobId)).run();
    return id;
  }

  knowsSession(sessionId: string): boolean {
    const row = this.db
      .select({ n: sql<number>`count(*)` })
      .from(jobs)
      .where(or(eq(SESSION_COLUMN.script, sessionId), eq(SESSION_COLUMN.scenes, sessionId)))
      .get();
    return (row?.n ?? 0) > 0;
  }

  private static retargetPool(raw: string, oldPath: string, newPath: string): string[] {
    try {
      const parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed) ? parsed.map((p) => (p === oldPath ? newPath : p)) : [];
    } catch {
      return [];
    }
  }

  private static toJob(r: typeof jobs.$inferSelect): Job {
    // Порядок полів — як у колонках: у JSON-відповіді він видимий і звіряється договором.
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      target_sec: r.targetSec,
      slug: r.slug,
      composition_id: r.compositionId,
      voice: r.voice,
      research: r.research,
      music_mode: r.musicMode as MusicMode,
      music_track: r.musicTrack,
      music_duration_sec: r.musicDurationSec,
      status: r.status as JobStatus,
      state_json: r.stateJson,
      cost_usd: r.costUsd,
      error: r.error,
      created_at: r.createdAt,
      updated_at: r.updatedAt,
      script_session_id: r.scriptSessionId,
      scenes_session_id: r.scenesSessionId,
      scenes_primed: r.scenesPrimed,
      profiles_json: r.profilesJson,
      music_pool_json: r.musicPoolJson,
      refs_json: r.refsJson,
      script_mode: r.scriptMode as ScriptMode,
      script_text: r.scriptText,
      research_doc_name: r.researchDocName,
      research_doc_text: r.researchDocText,
      thumb_mode: r.thumbMode as ThumbMode,
      channel_id: r.channelId,
      video_app: r.videoApp,
    };
  }
}
