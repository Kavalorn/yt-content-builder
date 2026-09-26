import { Injectable } from "@nestjs/common";
import type { QueueSlot } from "@ycb/contracts";
import { LANES, STEP_KEYS, STEP_LANE, type Lane, type StepKey } from "../../../../platform/config";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { JournalService } from "../journal/journal.service";
import { Stop } from "../pipeline/pipeline-step";

/** `fresh` — задача ще не зробила жодного кроку, тож стоїть за початими. */
type Entry = { id: string; fresh: boolean };

/** Робота без задачі (пісочниця мініатюр): та сама відеокарта, тож теж через слот — після всіх смуг. */
export type Chore = { id: string; title: string; run: (signal: AbortSignal) => Promise<void> };

type Next = { id: string; lane: Lane } | { chore: Chore } | null;

/** Хто проганяє задачу в слоті; `handoff` — смуга вичерпана, задача йде в наступну. */
export type JobWorker = (jobId: string, signal: AbortSignal, lane: Lane) => Promise<"handoff" | string>;

/**
 * Один робочий слот на весь сервер і три смуги до нього: машина одна, і будь-які двоє
 * одночасно лише відбирають ресурс одне в одного. Порядок смуг (`tail`, `render`, `main`)
 * — «спершу дороби почате»; у смузі початі стоять перед новими. Слот звільняється на
 * паузі:
 */
@Injectable()
export class JobQueue {
  private readonly lanes = Object.fromEntries(LANES.map((lane) => [lane, [] as Entry[]])) as Record<Lane, Entry[]>;
  private readonly chores: Chore[] = [];
  private readonly controllers = new Map<string, AbortController>();
  private current: string | null = null;
  private currentChore: string | null = null;
  private choreAbort: AbortController | null = null;
  private pumping = false;
  private worker: JobWorker | null = null;

  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly journal: JournalService,
  ) {}

  /** Конвеєр під'єднується сам, коли піднявся: черга про його кроки не знає. */
  bindWorker(worker: JobWorker): void {
    this.worker = worker;
  }

  currentJob(): string | null {
    return this.current;
  }

  isRunning(jobId: string): boolean {
    return this.current === jobId;
  }

  /** Усі, хто чекає, у порядку, в якому їх візьмуть. */
  queued(): string[] {
    return LANES.flatMap((lane) => this.lanes[lane].map((e) => e.id));
  }

  inFlight(jobId: string): boolean {
    return this.current === jobId || LANES.some((lane) => this.lanes[lane].some((e) => e.id === jobId));
  }

  /** `place` 0 — працює; далі — скільки задач піде перед нею, наскрізно по смугах. */
  slotOf(jobId: string): QueueSlot | null {
    if (this.current === jobId) return { lane: this.laneFor(jobId), place: 0 };
    let ahead = 0;
    for (const lane of LANES) {
      const idx = this.lanes[lane].findIndex((e) => e.id === jobId);
      if (idx >= 0) return { lane, place: ahead + idx + 1 };
      ahead += this.lanes[lane].length;
    }
    return null;
  }

  enqueue(jobId: string): void {
    if (this.inFlight(jobId)) return;
    const lane = this.lanes[this.laneFor(jobId)];
    const fresh = this.isFresh(jobId);
    // Почата стає перед новоствореними, але за іншими початими.
    const at = fresh ? -1 : lane.findIndex((e) => e.fresh);
    lane.splice(at < 0 ? lane.length : at, 0, { id: jobId, fresh });

    this.jobs.setStatus(jobId, "pending");
    this.journal.stateChanged(jobId);
    this.announce();
    void this.pump();
  }

  cancel(jobId: string): void {
    for (const lane of LANES) {
      const idx = this.lanes[lane].findIndex((e) => e.id === jobId);
      if (idx >= 0) {
        this.lanes[lane].splice(idx, 1);
        this.announce();
      }
    }
    const controller = this.controllers.get(jobId);
    if (controller) {
      controller.abort(new Stop());
      return;
    }
    this.jobs.setStatus(jobId, "cancelled");
    this.journal.stateChanged(jobId);
  }

  /** `false` — обривати нічого: процесу під кроком уже немає. */
  stopStep(jobId: string, key: StepKey): boolean {
    const controller = this.controllers.get(jobId);
    if (!controller) return false;
    controller.abort(new Stop(key));
    return true;
  }

  choreSlot(id: string): { place: number } | null {
    if (this.currentChore === id) return { place: 0 };
    const idx = this.chores.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    const jobs = LANES.reduce((sum, lane) => sum + this.lanes[lane].length, 0);
    return { place: jobs + idx + 1 + (this.current ? 1 : 0) };
  }

  choreInFlight(id: string): boolean {
    return this.currentChore === id || this.chores.some((c) => c.id === id);
  }

  enqueueChore(chore: Chore): void {
    if (this.choreInFlight(chore.id)) return;
    this.chores.push(chore);
    void this.pump();
  }

  /** `false` — знімати нічого: роботи вже немає ні в черзі, ні в слоті. */
  cancelChore(id: string): boolean {
    const idx = this.chores.findIndex((c) => c.id === id);
    if (idx >= 0) {
      this.chores.splice(idx, 1);
      return true;
    }
    if (this.currentChore === id) {
      this.choreAbort?.abort(new Stop());
      return true;
    }
    return false;
  }

  /**
   * Після перезапуску сервера — назад у чергу; кроки розберуться за
   * артефактами на диску. Крок задачі, що зараз у слоті, живий і дорахує себе сам.
   */
  resumeInterrupted(): void {
    this.steps.closeInterrupted(this.current ? [this.current] : []);
    for (const job of this.jobs.list()) {
      if (job.status !== "running" && job.status !== "pending") continue;
      if (this.inFlight(job.id)) continue;
      this.journal.log(job.id, null, "сервер перезапустився — продовжую з першого незавершеного кроку");
      this.enqueue(job.id);
    }
  }

  /** Смуга — з бази: крок могли скинути ззовні, і «домалювати мініатюру» веде просто в `tail`. */
  private laneFor(jobId: string): Lane {
    const steps = this.steps.list(jobId);
    const open = STEP_KEYS.find((key) => {
      const step = steps.find((s) => s.key === key);
      return step && step.status !== "done" && step.status !== "skipped";
    });
    return open ? STEP_LANE[open] : "main";
  }

  private isFresh(jobId: string): boolean {
    return !this.steps.list(jobId).some((s) => s.status === "done" || s.status === "skipped");
  }

  /** Номер наскрізний: зрушення в одній смузі міняє місце всім, хто чекає. */
  private announce(): void {
    for (const lane of LANES) for (const entry of this.lanes[lane]) this.journal.stateChanged(entry.id);
  }

  private take(): Next {
    for (const lane of LANES) {
      const entry = this.lanes[lane].shift();
      if (entry) return { id: entry.id, lane };
    }
    const chore = this.chores.shift();
    return chore ? { chore } : null;
  }

  private async pump(): Promise<void> {
    if (this.pumping) return;
    this.pumping = true;
    try {
      for (let next = this.take(); next; next = this.take()) {
        if ("chore" in next) await this.runChore(next.chore);
        // Смуга вичерпана — задача переходить у наступну; `enqueue` сам порахує смугу з бази.
        else if (await this.runJob(next.id, next.lane)) this.enqueue(next.id);
      }
    } finally {
      this.pumping = false;
    }
  }

  /** `true` — handoff у наступну смугу. */
  private async runJob(jobId: string, lane: Lane): Promise<boolean> {
    const controller = new AbortController();
    this.current = jobId;
    this.controllers.set(jobId, controller);
    this.announce();
    try {
      if (!this.worker) throw new Error("конвеєр ще не піднявся");
      return (await this.worker(jobId, controller.signal, lane)) === "handoff";
    } catch (err) {
      // Сюди падає лише справжня несподіванка: задача має лишитись видимо впалою.
      const message = (err as Error).message ?? String(err);
      this.journal.log(jobId, null, `непередбачена помилка: ${message}`, "error");
      this.jobs.setStatus(jobId, "failed", message);
      this.journal.stateChanged(jobId);
      return false;
    } finally {
      this.controllers.delete(jobId);
      this.current = null;
    }
  }

  /** Про свій зрив робота каже сама там, де на неї дивляться; насос через неї не спиняється. */
  private async runChore(chore: Chore): Promise<void> {
    const controller = new AbortController();
    this.currentChore = chore.id;
    this.choreAbort = controller;
    this.announce();
    try {
      await chore.run(controller.signal);
    } catch {
      // Мовчки.
    } finally {
      this.currentChore = null;
      this.choreAbort = null;
      this.announce();
    }
  }
}
