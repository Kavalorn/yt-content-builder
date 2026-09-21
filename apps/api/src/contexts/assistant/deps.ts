import { DrizzleCallLogRepository } from "./infrastructure/persistence/drizzle-call-log.repository";
import {
  LegacyJobsForLimits,
  LegacyJournal,
  LegacyProfiles,
} from "./infrastructure/host/production.adapter";
import type { CallLog } from "./domain/ports/call-log.port";
import type { JobsForLimits, Journal, Profiles } from "./domain/ports/host.port";

/**
 * Складання контексту: тут і тільки тут порти зустрічаються з реалізаціями.
 *
 * Сценарії (`application/*`) знають лише про інтерфейси, тому підмінити книгу
 * викликів на тестову або журнал на мовчазний — це правка цього файлу, а не
 * пошук по коду.
 */

export const callLog: CallLog = new DrizzleCallLogRepository();
export const profiles: Profiles = new LegacyProfiles();
export const journal: Journal = new LegacyJournal();
export const jobsForLimits: JobsForLimits = new LegacyJobsForLimits();
