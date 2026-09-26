export { AssistantModule } from "./assistant.module";

export { ModelCallService } from "./application/model-call/model-call.service";
export { ModelCallHistory } from "./application/model-call/model-call.history";
export type { CallContext, CallOptions } from "./application/model-call/model-call.types";
export { ModelCatalogService } from "./application/catalog/model-catalog.service";
export { ModelLimitService } from "./application/limits/model-limit.service";
export { SessionTranscriptService } from "./application/sessions/session-transcript.service";
/** Ключі провайдерів — сусідам, що самі ходять до OpenRouter (пісочниця картинок). */
export { ProviderKeyStore } from "./domain/ports/provider-key-store.port";

export type { Dialect } from "./domain/engine/dialect";
export type { ModelResult } from "./domain/engine/model-engine";
export type { CallLogRow } from "./domain/ports/call-log.port";
export type { LimitedJob } from "./domain/limits/limit-schedule";
export { LimitError } from "./domain/limits/limit.error";

/** Порти, якими помічник питає виробництво; реалізує їх виробництво. */
export { JobJournal, type JournalLevel } from "./domain/ports/job-journal.port";
export { JobProfiles, type SessionPhase } from "./domain/ports/job-profiles.port";
export { LimitedJobs, type FailedJob } from "./domain/ports/limited-jobs.port";
export type { LimitState } from "./domain/limits/limit-schedule";
