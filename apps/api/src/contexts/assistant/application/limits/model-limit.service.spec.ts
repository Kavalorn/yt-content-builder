import { describe, expect, it, vi } from "vitest";
import type { LimitState } from "../../domain/limits/limit-schedule";
import type { JobJournal } from "../../domain/ports/job-journal.port";
import type { FailedJob, LimitedJobs } from "../../domain/ports/limited-jobs.port";
import type { AssistantPreferences } from "../preferences/assistant-preferences";
import { ModelLimitService } from "./model-limit.service";

const NOW = 1_000_000;

class FakeJobs implements LimitedJobs {
  readonly enqueued: string[] = [];

  constructor(
    private readonly jobs: FailedJob[],
    private readonly states: Record<string, LimitState>,
  ) {}

  failed(): FailedJob[] {
    return this.jobs;
  }

  limitState(jobId: string): LimitState {
    return this.states[jobId] ?? {};
  }

  patchLimitState(jobId: string, patch: LimitState): void {
    this.states[jobId] = { ...this.states[jobId], ...patch };
  }

  enqueue(jobId: string): void {
    this.enqueued.push(jobId);
  }
}

function service(jobs: FakeJobs, autoResume = true) {
  const journal = { log: vi.fn(), publishLive: vi.fn(), stateChanged: vi.fn() } satisfies JobJournal;
  const preferences = { autoResumeOnLimit: () => autoResume } as AssistantPreferences;
  return new ModelLimitService(jobs, journal, preferences);
}

describe("продовження після ліміту", () => {
  const jobs = () =>
    new FakeJobs(
      [
        { id: "fresh", title: "Свіже", createdAt: 300 },
        { id: "old", title: "Старе", createdAt: 100 },
        { id: "later", title: "Ще рано", createdAt: 50 },
        { id: "spent", title: "Вичерпане", createdAt: 10 },
      ],
      {
        fresh: { limitRetryAt: NOW - 10, limitTries: 1 },
        old: { limitRetryAt: NOW - 5, limitTries: 3 },
        later: { limitRetryAt: NOW + 60_000, limitTries: 1 },
        spent: { limitRetryAt: NOW - 100, limitTries: 9 },
      },
    );

  it("піднімає по одній — найстаршу з тих, кому вже пора, а не з найранішою годиною", () => {
    const fake = jobs();
    service(fake).resumeNextDue(NOW);
    expect(fake.enqueued).toEqual(["old"]);
    expect(fake.limitState("old").limitRetryAt).toBeUndefined();
  });

  it("без автопродовження нікого не чіпає", () => {
    const fake = jobs();
    service(fake, false).resumeNextDue(NOW);
    expect(fake.enqueued).toEqual([]);
  });

  it("список для панелі — за годиною, з позначкою вичерпаних", () => {
    const list = service(jobs()).limitedJobs();
    expect(list.map((j) => j.id)).toEqual(["spent", "fresh", "old", "later"]);
    expect(list.find((j) => j.id === "spent")?.exhausted).toBe(true);
  });
});
