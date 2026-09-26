import { Injectable } from "@nestjs/common";
import type { LiveCall } from "@ycb/contracts";
import type { JobEvent, LogLevel } from "../../domain/job";
import { JobEventRepository } from "../../infrastructure/persistence/job-event.repository";

type Listener = (event: JobEvent) => void;

/**
 * Журнал і жива стрічка — одне джерело. Подія спершу лягає в базу, потім
 * розходиться підписникам: вкладка, відкрита посеред озвучки, добирає
 * історію за `id`, і жоден рядок не губиться на межі.
 */
@Injectable()
export class JournalService {
  private readonly listeners = new Map<string, Set<Listener>>();

  constructor(private readonly events: JobEventRepository) {}

  subscribe(jobId: string, listener: Listener): () => void {
    const set = this.listeners.get(jobId) ?? new Set<Listener>();
    this.listeners.set(jobId, set);
    set.add(listener);
    return () => {
      set.delete(listener);
      if (set.size === 0) this.listeners.delete(jobId);
    };
  }

  log(jobId: string, stepKey: string | null, message: string, level: LogLevel = "info"): JobEvent {
    const event = this.events.add(jobId, stepKey, message, level);
    this.notify(jobId, event);
    return event;
  }

  /** UI перечитує картку кроків. */
  stateChanged(jobId: string): void {
    this.notify(jobId, { id: -1, job_id: jobId, step_key: null, ts: Date.now(), level: "state", message: "" });
  }

  /**
   * Знімок виклику, що триває, — двічі на секунду, тож у базу не пишеться.
   * `null` — виклик завершився, і рядок має зникнути.
   */
  live(jobId: string, live: LiveCall | null): void {
    this.notify(jobId, {
      id: -1,
      job_id: jobId,
      step_key: live?.stepKey ?? null,
      ts: Date.now(),
      level: "live",
      message: live ? JSON.stringify(live) : "",
    });
  }

  private notify(jobId: string, event: JobEvent): void {
    for (const listener of this.listeners.get(jobId) ?? []) {
      try {
        listener(event);
      } catch {
        // Мертвий сокет не має валити крок, який його породив.
      }
    }
  }
}
