/**
 * Таблиці контексту виробництва: задача та все, що до неї прив'язано.
 *
 * Знято з бази, яка працює з першого відео, тому тут є й сліди минулого:
 * `research` і `scenes_primed` не читає жоден рядок коду, але колонки лишаються
 * — прибирати їх окремою міграцією заради охайності не варто, поки в базі
 * шістнадцять готових відео.
 */
import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const jobs = sqliteTable("jobs", {
	id: text().primaryKey(),
	title: text().notNull(),
	description: text().default("").notNull(),
	targetSec: integer("target_sec").notNull(),
	slug: text(),
	compositionId: text("composition_id"),
	voice: text().notNull(),
	research: integer().default(1).notNull(),
	musicMode: text("music_mode").default("pick").notNull(),
	musicTrack: text("music_track"),
	musicDurationSec: real("music_duration_sec"),
	status: text().default("pending").notNull(),
	stateJson: text("state_json").default("{}").notNull(),
	costUsd: real("cost_usd").default(0).notNull(),
	error: text(),
	createdAt: integer("created_at").notNull(),
	updatedAt: integer("updated_at").notNull(),
	scriptSessionId: text("script_session_id"),
	scenesSessionId: text("scenes_session_id"),
	scenesPrimed: integer("scenes_primed").default(0).notNull(),
	profilesJson: text("profiles_json").default("{}").notNull(),
	musicPoolJson: text("music_pool_json").default("[]").notNull(),
	refsJson: text("refs_json").default("[]").notNull(),
	scriptMode: text("script_mode").default("write").notNull(),
	scriptText: text("script_text").default("").notNull(),
	thumbMode: text("thumb_mode").default("design").notNull(),
	/**
	 * Канал, для якого відео, — id каналу YouTube, без зовнішнього ключа. Канал
	 * можуть прибрати зі списку, а відео його лишаються: повернуться до нього,
	 * щойно канал підключать знову, бо id той самий.
	 */
	channelId: text("channel_id"),
	/**
	 * Відео-аппа, у якій лежать файли цього відео, — шлях від кореня монорепо.
	 * Записується в мить створення, з аппи каналу, і далі не міняється: сцени,
	 * озвучка й рендер лежать саме там, хай канал потім і переїде на іншу.
	 * `NULL` — аппа з `config.json`: у ній робились усі відео до цієї колонки.
	 */
	videoApp: text("video_app"),
});

export const jobSteps = sqliteTable("job_steps", {
	jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" } ),
	key: text().notNull(),
	idx: integer().notNull(),
	mode: text().default("auto").notNull(),
	status: text().default("pending").notNull(),
	interacted: integer().default(0).notNull(),
	startedAt: integer("started_at"),
	finishedAt: integer("finished_at"),
	costUsd: real("cost_usd").default(0).notNull(),
	artifactsJson: text("artifacts_json").default("{}").notNull(),
	error: text(),
	redo: integer().default(0).notNull(),
	workedMs: integer("worked_ms").default(0).notNull(),
	startedOk: integer("started_ok").default(0).notNull(),
},
(table) => [
	primaryKey({ columns: [table.jobId, table.key], name: "job_steps_job_id_key_pk"})
]);

export const events = sqliteTable("events", {
	id: integer().primaryKey({ autoIncrement: true }),
	jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" } ),
	stepKey: text("step_key"),
	ts: integer().notNull(),
	level: text().default("info").notNull(),
	message: text().notNull(),
},
(table) => [
	index("events_job_idx").on(table.jobId, table.id),
]);

export const jobNotes = sqliteTable("job_notes", {
	id: text().primaryKey(),
	jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" } ),
	text: text().default("").notNull(),
	shotsJson: text("shots_json").default("[]").notNull(),
	createdAt: integer("created_at").notNull(),
},
(table) => [
	index("notes_job_idx").on(table.jobId, table.createdAt),
]);

export const drafts = sqliteTable("drafts", {
	id: text().primaryKey(),
	title: text().default("").notNull(),
	hint: text().default("").notNull(),
	bodyJson: text("body_json").notNull(),
	createdAt: integer("created_at").notNull(),
	updatedAt: integer("updated_at").notNull(),
});
