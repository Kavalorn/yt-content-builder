import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, gte, isNotNull, ne, notInArray, sql } from "drizzle-orm";
import { config, STEP_KEYS, type StepKey, type StepMode } from "../../../../platform/config";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import type { JobStep, StepStatus } from "../../domain/job";
import { events, jobSteps, jobs } from "./schema";

const FINISHED: StepStatus[] = ["done", "failed", "skipped"];

/** Кроки задач: статус, режим, згода людини, артефакти й відпрацьований час. */
@Injectable()
export class JobStepRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /**
   * Догін рядків кроків у задачах, створених до появи нового ключа, і
   * вирівнювання `idx` під `STEP_KEYS`. Ідемпотентний: на другому старті — нуль записів.
   *
   * Задача, що вже пішла далі нового кроку, отримує його пропущеним: інакше
   * перший же її прогін — хоч перемалювати мініатюру — покликав би модель на
   * крок, якого відео не потребує.
   */
  backfill(): void {
    this.db.transaction((tx) => {
      for (const { id } of tx.select({ id: jobs.id }).from(jobs).all()) {
        const have = new Map(
          tx
            .select({ key: jobSteps.key, status: jobSteps.status })
            .from(jobSteps)
            .where(eq(jobSteps.jobId, id))
            .all()
            .map((row) => [row.key, row.status]),
        );
        STEP_KEYS.forEach((key, idx) => {
          if (have.has(key)) return;
          const passed = STEP_KEYS.slice(idx + 1).some((later) => (have.get(later) ?? "pending") !== "pending");
          tx.insert(jobSteps)
            .values({
              jobId: id,
              key,
              idx,
              mode: config.defaultStepModes[key] ?? "auto",
              status: passed ? "skipped" : "pending",
            })
            .onConflictDoNothing()
            .run();
        });
      }
      STEP_KEYS.forEach((key, idx) => {
        tx.update(jobSteps)
          .set({ idx })
          .where(and(eq(jobSteps.key, key), ne(jobSteps.idx, idx)))
          .run();
      });
    });
  }

  list(jobId: string): JobStep[] {
    return this.db
      .select()
      .from(jobSteps)
      .where(eq(jobSteps.jobId, jobId))
      .orderBy(asc(jobSteps.idx))
      .all()
      .map(JobStepRepository.toStep);
  }

  get(jobId: string, key: StepKey): JobStep | null {
    const row = this.db.select().from(jobSteps).where(this.of(jobId, key)).get();
    return row ? JobStepRepository.toStep(row) : null;
  }

  /** Вихід із `running` — єдиний момент, коли відомо, скільки було роботи; пауза сюди не входить. */
  setStatus(jobId: string, key: StepKey, status: StepStatus, error?: string | null): void {
    const ts = Date.now();
    if (status !== "running") {
      this.db
        .update(jobSteps)
        .set({ workedMs: sql`${jobSteps.workedMs} + (${ts} - ${jobSteps.startedAt})` })
        .where(and(this.of(jobId, key), eq(jobSteps.status, "running"), isNotNull(jobSteps.startedAt)))
        .run();
    }

    const started = status === "running" ? ts : null;
    this.db
      .update(jobSteps)
      .set({
        status,
        error: error ?? null,
        startedAt: sql`COALESCE(${started}, ${jobSteps.startedAt})`,
        finishedAt: FINISHED.includes(status) ? ts : null,
      })
      .where(this.of(jobId, key))
      .run();
    this.db.update(jobs).set({ updatedAt: ts }).where(eq(jobs.id, jobId)).run();
  }

  setMode(jobId: string, key: StepKey, mode: StepMode): void {
    this.db.update(jobSteps).set({ mode }).where(this.of(jobId, key)).run();
  }

  setInteracted(jobId: string, key: StepKey, value = true): void {
    this.db.update(jobSteps).set({ interacted: value ? 1 : 0 }).where(this.of(jobId, key)).run();
  }

  /** Дозвіл на запуск дорогого кроку. Одноразовий: `resetFrom` його знімає. */
  setStarted(jobId: string, key: StepKey, value = true): void {
    this.db.update(jobSteps).set({ startedOk: value ? 1 : 0 }).where(this.of(jobId, key)).run();
  }

  setArtifacts(jobId: string, key: StepKey, artifacts: unknown): void {
    this.db.update(jobSteps).set({ artifactsJson: JSON.stringify(artifacts) }).where(this.of(jobId, key)).run();
  }

  /** «Перезапустити з цього місця»: `redo` каже, що артефакти на диску не рахуються за готовність. */
  resetFrom(jobId: string, key: StepKey): void {
    const idx = STEP_KEYS.indexOf(key);
    if (idx < 0) return;
    this.db
      .update(jobSteps)
      .set({
        status: "pending",
        error: null,
        startedAt: null,
        finishedAt: null,
        workedMs: 0,
        interacted: 0,
        startedOk: 0,
        redo: 1,
      })
      .where(and(eq(jobSteps.jobId, jobId), gte(jobSteps.idx, idx)))
      .run();
  }

  /**
   * Дорахувати час кроків, що лишились у `running` після падіння сервера — до
   * їхньої останньої події. `alive` — задачі, чий крок живий попри рядок
   * (гаряче перезавантаження): їх не чіпаємо.
   */
  closeInterrupted(alive: string[] = []): void {
    const running = and(eq(jobSteps.status, "running"), isNotNull(jobSteps.startedAt));
    this.db
      .update(jobSteps)
      .set({
        workedMs: sql`${jobSteps.workedMs} + MAX(0, COALESCE(
          (SELECT MAX(${events.ts}) FROM ${events}
            WHERE ${events.jobId} = ${jobSteps.jobId} AND ${events.stepKey} = ${jobSteps.key}),
          (SELECT ${jobs.updatedAt} FROM ${jobs} WHERE ${jobs.id} = ${jobSteps.jobId}),
          ${jobSteps.startedAt}
        ) - ${jobSteps.startedAt})`,
      })
      .where(alive.length ? and(running, notInArray(jobSteps.jobId, alive)) : running)
      .run();
  }

  clearRedo(jobId: string, key: StepKey): void {
    this.db.update(jobSteps).set({ redo: 0 }).where(this.of(jobId, key)).run();
  }

  private of(jobId: string, key: StepKey) {
    return and(eq(jobSteps.jobId, jobId), eq(jobSteps.key, key));
  }

  private static toStep(r: typeof jobSteps.$inferSelect): JobStep {
    return {
      job_id: r.jobId,
      key: r.key as StepKey,
      idx: r.idx,
      mode: r.mode as StepMode,
      status: r.status as StepStatus,
      interacted: r.interacted,
      started_at: r.startedAt,
      finished_at: r.finishedAt,
      cost_usd: r.costUsd,
      artifacts_json: r.artifactsJson,
      error: r.error,
      redo: r.redo,
      worked_ms: r.workedMs,
      started_ok: r.startedOk,
    };
  }
}
