import { defaultProfile, sessionsOn, type StepKey } from "../../../../platform/config";
import {
  ensureSession,
  enqueue,
  getState,
  jobKnowsSession,
  listJobs,
  patchState,
  publish,
  publishLive,
  publishStateChange,
  resolveProfile,
  type JobState,
} from "../../../production/public-api";
import type { LiveCall } from "../../domain/live-call";
import type {
  JobsForLimits,
  Journal,
  Profile,
  ProfileKey,
  Profiles,
  SessionPhase,
} from "../../domain/ports/host.port";

/**
 * Тимчасовий адаптер до виробництва.
 *
 * Задача, її журнал і черга належать контексту виробництва, але він ще не
 * переїхав — поки що це модулі в `legacy/`. Увесь доступ до них зібраний тут,
 * в одному файлі, і схований за портами: коли виробництво стане контекстом,
 * ці три класи почнуть кликати його `public-api`, а сам контекст помічника не
 * зміниться жодним рядком.
 */

export class LegacyProfiles implements Profiles {
  resolve(jobId: string | null, key: ProfileKey): Profile {
    return jobId ? resolveProfile(jobId, key) : defaultProfile(key);
  }

  ensureSession(jobId: string, phase: SessionPhase): string {
    return ensureSession(jobId, phase);
  }

  sessionsOn(): boolean {
    return sessionsOn();
  }

  knowsSession(sessionId: string): boolean {
    return jobKnowsSession(sessionId);
  }
}

export class LegacyJournal implements Journal {
  log(jobId: string, stepKey: StepKey | null, message: string, level = "info"): void {
    publish(jobId, stepKey, message, level as "info");
  }

  live(jobId: string, _stepKey: StepKey | null, call: LiveCall | null): void {
    // Крок у події не передається: його бере сам знімок, і саме його читає
    // вкладка. Порт лишає аргумент, щоб не залежати від цієї дрібниці.
    publishLive(jobId, call);
  }

  stateChanged(jobId: string): void {
    publishStateChange(jobId);
  }
}

export class LegacyJobsForLimits implements JobsForLimits {
  failed() {
    return listJobs()
      .filter((job) => job.status === "failed")
      .map((job) => ({ id: job.id, createdAt: job.created_at, title: job.title }));
  }

  state(jobId: string): Record<string, unknown> {
    return getState(jobId) as Record<string, unknown>;
  }

  patchState(jobId: string, patch: Record<string, unknown>): void {
    patchState(jobId, patch as JobState);
  }

  enqueue(jobId: string): void {
    enqueue(jobId);
  }
}
