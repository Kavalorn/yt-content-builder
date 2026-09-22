/**
 * Таблиця контексту помічника: один рядок на завершений виклик Клода.
 *
 * Пишеться лише після вдалого виклику — обірваний нічого не коштує й сліду не
 * лишає. Звідси ж рахується вартість відео.
 */
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { jobs } from "../../../production/infrastructure/persistence/schema";

export const claudeCalls = sqliteTable("claude_calls", {
	id: integer().primaryKey({ autoIncrement: true }),
	jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" } ),
	stepKey: text("step_key").notNull(),
	label: text().notNull(),
	sessionId: text("session_id"),
	resumed: integer().default(0).notNull(),
	provider: text().default("anthropic").notNull(),
	model: text(),
	ts: integer().notNull(),
	durationMs: integer("duration_ms").default(0).notNull(),
	costUsd: real("cost_usd").notNull(),
	numTurns: integer("num_turns").default(0).notNull(),
	inTokens: integer("in_tokens").default(0).notNull(),
	outTokens: integer("out_tokens").default(0).notNull(),
	cacheWrite: integer("cache_write").default(0).notNull(),
	cacheRead: integer("cache_read").default(0).notNull(),
},
(table) => [
	index("calls_session_idx").on(table.sessionId),
	index("calls_job_idx").on(table.jobId, table.id),
]);
