import { Logger } from "@nestjs/common";
import type { LiveCall } from "@ycb/contracts";
import type { StepKey } from "../../../../platform/config";
import type { ModelProgress } from "../../domain/progress/model-progress";
import type { JobJournal } from "../../domain/ports/job-journal.port";
import { ProviderFault } from "../../domain/provider/provider-fault";
import { TalkLine } from "../../domain/talk-line";
import type { AssistantPreferences } from "../preferences/assistant-preferences";
import type { LiveCallRegistry } from "./live-call.registry";

const LOGGER = new Logger("Models");

export type CallReportStart = {
  jobId: string | null;
  stepKey: StepKey;
  label: string;
  provider: string;
  model: string;
  effort: string | null;
  sessionId: string | null;
};

/**
 * Що видно про один виклик ззовні: живий знімок, паузи перед повтором і
 * проговорене моделлю. Без задачі показувати нікому — тоді звіт мовчить, і
 * лише паузи перед повтором лягають у лог.
 */
export class CallReport {
  private readonly jobId: string | null;
  private readonly live: LiveCall;

  constructor(
    private readonly liveCalls: LiveCallRegistry,
    private readonly journal: JobJournal,
    private readonly preferences: AssistantPreferences,
    private readonly start: CallReportStart,
  ) {
    const now = Date.now();
    this.jobId = start.jobId;
    this.live = {
      jobId: start.jobId ?? "",
      stepKey: start.stepKey,
      label: start.label,
      model: start.model,
      effort: start.effort,
      sessionId: start.sessionId,
      startedAt: now,
      phase: "starting",
      tool: null,
      retry: null,
      turns: 0,
      movedAt: now,
      usage: { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, thinking: 0 },
    };
  }

  /** Перші півхвилини нічого не відбувається — саме тоді найважливіше бачити, що виклик іде. */
  opened(): void {
    this.publishLive();
  }

  /** Галочку читаємо на кожній репліці: її вмикають посеред годинного кроку. */
  talked(text: string): void {
    if (!this.jobId || !this.preferences.logTalk()) return;
    const line = TalkLine.from(text);
    if (line) this.journal.log(this.jobId, this.start.stepKey, line, "talk");
  }

  retrying(attempt: number, of: number, delayMs: number, error: string): void {
    const fault = ProviderFault.explain(error);
    const line = `${this.start.provider} відмовив: ${fault.text}. Чекаю ${CallReport.formatWait(delayMs)}, спроба ${attempt} зі ${of}`;
    // Без задачі журналу немає — але паузи коротких кнопок (зміст новини) мусять лишити слід хоч у лозі.
    if (!this.jobId) {
      LOGGER.warn(`${this.start.label}: ${line}`);
      return;
    }
    this.journal.log(this.jobId, this.start.stepKey, line, "warn");
    const now = Date.now();
    Object.assign(this.live, {
      phase: "waiting",
      tool: null,
      movedAt: now,
      retry: { attempt, of, until: now + delayMs, why: fault.text },
    });
    this.publishLive();
  }

  /** Модель беремо з потоку: конфіг каже «sonnet», а відповідає конкретна версія. */
  progressed(progress: ModelProgress): void {
    Object.assign(this.live, {
      retry: null,
      movedAt: progress.movedAt,
      model: progress.model ?? this.live.model,
      phase: progress.phase,
      tool: progress.tool,
      turns: progress.turns,
      usage: progress.usage,
    });
    this.publishLive();
  }

  closed(): void {
    if (!this.jobId) return;
    this.liveCalls.clear(this.jobId);
    this.journal.publishLive(this.jobId, null);
  }

  private publishLive(): void {
    if (!this.jobId) return;
    this.liveCalls.set(this.live);
    this.journal.publishLive(this.jobId, this.live);
  }

  private static formatWait(delayMs: number): string {
    return delayMs >= 60_000 ? `${Math.round(delayMs / 60_000)} хв` : `${Math.round(delayMs / 1000)} с`;
  }
}
