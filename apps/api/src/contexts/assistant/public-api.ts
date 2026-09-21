/**
 * Контекст помічника: усе, що стосується викликів моделі.
 *
 * Сусіди беруть звідси чотири речі — покликати модель, подивитись, що вона
 * робить зараз, прочитати книгу викликів і дізнатись про ліміт. Як саме
 * запускається `claude`, де лежать стрічки розмов і в якій таблиці облік —
 * їхня справа не стосується.
 */

export { callClaude, type ClaudeCtx, type CallOptions } from "./application/call-claude";
export { getLive } from "./application/live-call.store";
export type { LiveCall, LivePhase, LiveUsage } from "./domain/live-call";
export { MODELS, PRICED_AT, type ModelInfo } from "./domain/models";
export { SAYS, talkLine } from "./domain/talk";
export { setTalk, talkOn } from "./application/talk-flag";
export { isLimit, LimitError, type ClaudeResult, type ClaudeUsage } from "./infrastructure/cli/claude-cli";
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
