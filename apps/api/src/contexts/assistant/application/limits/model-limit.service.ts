import { Injectable } from "@nestjs/common";
import { LimitSchedule, type LimitedJob } from "../../domain/limits/limit-schedule";
import { JobJournal } from "../../domain/ports/job-journal.port";
import { LimitedJobs } from "../../domain/ports/limited-jobs.port";
import { AssistantPreferences } from "../preferences/assistant-preferences";

/**
 * Ліміт моделі — не поломка, а пауза. Задача лишається впалою, але з міткою
 * «коли пробувати далі», і її підніме вартовий. Найдешевша перевірка ліміту —
 * сама спроба продовжити: виклик, що впирається в ліміт, нічого не коштує.
 */
@Injectable()
export class ModelLimitService {
  constructor(
    private readonly jobs: LimitedJobs,
    private readonly journal: JobJournal,
    private readonly preferences: AssistantPreferences,
  ) {}

  autoResume(): boolean {
    return this.preferences.autoResumeOnLimit();
  }

  /** Мітка ставиться й без автопродовження: його вмикають і тоді, коли все вже стало. */
  mark(jobId: string, message: string): number {
    const next = LimitSchedule.next(this.jobs.limitState(jobId), message);
    this.jobs.patchLimitState(jobId, next);
    return next.limitRetryAt;
  }

  clear(jobId: string): void {
    if (!LimitSchedule.isMarked(this.jobs.limitState(jobId))) return;
    this.jobs.patchLimitState(jobId, LimitSchedule.CLEARED);
  }

  /** Однакова година — норма: ліміт відпускає всіх разом, тож порядок вирішує вік задачі. */
  limitedJobs(): LimitedJob[] {
    return this.jobs
      .failed()
      .flatMap((job): LimitedJob[] => {
        const state = this.jobs.limitState(job.id);
        if (!state.limitRetryAt) return [];
        const tries = state.limitTries ?? 1;
        return [
          {
            ...job,
            retryAt: state.limitRetryAt,
            tries,
            exhausted: LimitSchedule.isExhausted(tries),
            message: state.limitMessage ?? null,
          },
        ];
      })
      .sort((a, b) => a.retryAt - b.retryAt || a.createdAt - b.createdAt);
  }

  /**
   * Піднімає найстаршу задачу, якій уже пора, — по одній за раз: ліміт
   * відпускає всіх одразу, і десяток задач одним тиком дали б десяток однакових
   * падінь. Першість — за віком, а не за `retryAt`: інакше задача з кількома
   * невдачами позаду відкидалась би щоразу далі назад.
   */
  resumeNextDue(now = Date.now()): void {
    if (!this.autoResume()) return;
    const [next] = this.limitedJobs()
      .filter((job) => job.retryAt <= now && !job.exhausted)
      .sort((a, b) => a.createdAt - b.createdAt);
    if (!next) return;

    // Мітку знімаємо до постановки в чергу: нове падіння поставить нову годину.
    this.jobs.patchLimitState(next.id, { limitRetryAt: undefined });
    this.journal.log(next.id, null, `ліміт мав уже відпустити — пробую далі (спроба ${next.tries})`);
    this.journal.stateChanged(next.id);
    this.jobs.enqueue(next.id);
  }
}
