/**
 * Контекст помічника: усе, що стосується викликів моделі.
 *
 * Сусіди беруть звідси чотири речі — покликати модель, подивитись, що вона
 * робить зараз, прочитати книгу викликів і дізнатись про ліміт. Як саме
 * запускається `claude`, де лежать стрічки розмов і в якій таблиці облік —
 * їхня справа не стосується.
 */

export { callModel, dialectFor, profileFor, type CallCtx, type CallOptions } from "./application/call-model";
export { catalog, modelOf, providers, providerReady } from "./application/catalog";
export {
  checkProviderKey,
  dropProviderKey,
  saveProviderKey,
  type SaveResult,
} from "./application/provider-keys";
export type { Dialect } from "./application/dialect";
export { engineOf, needsConfirm, sortModels, unfit } from "./domain/model-choice";
export type { ModelResult } from "./domain/ports/model-engine.port";
export { getLive } from "./application/live-call.store";
export type { LiveCall, LivePhase, LiveUsage } from "./domain/live-call";
export { CLAUDE_MODELS } from "./domain/models";
export { claudePricedAt, watchClaudeModels } from "./application/claude-models";
export { SAYS, talkLine } from "./domain/talk";
export { setTalk, talkOn } from "./application/talk-flag";
export { isLimit, LimitError } from "./domain/limit";
export {
  autoResume,
  clearLimit,
  markLimited,
  setAutoResume,
  waiting,
  watchLimits,
  type Waiting,
} from "./application/limits";
export { locateSession, readSession, type SessionEntry, type SessionPage } from "./infrastructure/transcripts/session-reader";
export { callLog } from "./deps";
export type { CallRow } from "./domain/ports/call-log.port";
