import { Injectable, type OnApplicationShutdown } from "@nestjs/common";
import type { Job, JobState } from "../../domain/job";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JournalService } from "../journal/journal.service";
import { JobQueue } from "../queue/job-queue.service";

/** Дешево: кожен тик — лише читання власної бази. Старт на пів хвилини пізніше нічого не міняє. */
const TICK_MS = 30_000;

const when = (at: number) => new Date(at).toLocaleString("uk-UA");

/**
 * Відкладений старт: задача вже заведена, але в чергу стає о призначеній
 * годині.
 *
 * Година лежить у стані задачі, а не в таймері: перезапуск сервера її не
 * губить, а пропущену — сервер у ту мить лежав — вартовий підніме першим же
 * тиком після підйому.
 */
@Injectable()
export class ScheduledStarts implements OnApplicationShutdown {
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly jobs: JobRepository,
    private readonly journal: JournalService,
    private readonly queue: JobQueue,
  ) {}

  /**
   * Вартовий. Його вмикає модуль — після того, як у чергу повернулось
   * перерване: почате має йти перед тим, що лише настало.
   */
  watch(): void {
    this.startDue();
    this.timer ??= setInterval(() => this.startDue(), TICK_MS).unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  schedule(jobId: string, at: number): void {
    this.jobs.patchState(jobId, { startAt: at });
    this.jobs.setStatus(jobId, "scheduled");
    this.journal.log(jobId, null, `старт заплановано на ${when(at)}`);
    this.journal.stateChanged(jobId);
  }

  /**
   * Усі, кому вже пора, — в порядку призначених годин. Разом, а не по одній:
   * слот усе одно один, і далі їх розведе сама черга.
   */
  startDue(now = Date.now()): void {
    const due = this.jobs
      .list()
      .filter((job) => job.status === "scheduled")
      .map((job) => ({ job, at: ScheduledStarts.startAt(job) }))
      .filter(({ at }) => at <= now)
      .sort((a, b) => a.at - b.at || a.job.created_at - b.job.created_at);
    for (const { job } of due) this.start(job.id, "настав запланований час — стаю в чергу");
  }

  /** Не чекати години: людина передумала відкладати. */
  startNow(jobId: string): void {
    this.start(jobId, "запускаю зараз, не чекаючи запланованого часу");
  }

  /** Спинена запланована сама вже не піде — її година більше нічого не значить. */
  drop(jobId: string): void {
    this.jobs.patchState(jobId, { startAt: undefined });
  }

  private start(jobId: string, message: string): void {
    this.drop(jobId);
    this.journal.log(jobId, null, message);
    this.queue.enqueue(jobId);
  }

  /** Години немає — пора вже: заплановане без часу інакше не пішло б ніколи. */
  private static startAt(job: Job): number {
    return (JSON.parse(job.state_json) as JobState).startAt ?? 0;
  }
}
