import { beforeAll, describe, expect, it } from "vitest";
import { prepareDb } from "./harness";

/**
 * Новий крок у задачах, заведених до нього.
 *
 * Задача, що вже пішла далі нового кроку, отримує його пропущеним: інакше
 * перший же її прогін — хоч перемалювати мініатюру — покликав би модель на
 * крок, якого готове відео не потребує. Задача, що до нього ще не дійшла, —
 * у черзі: крок відпрацює, коли вона туди дійде.
 */

type Steps = import("../src/contexts/production/infrastructure/persistence/job-step.repository").JobStepRepository;

let steps: Steps;

beforeAll(async () => {
  await prepareDb(async (sqlite) => {
    const { STEP_KEYS } = await import("../src/platform/config");
    const { db } = await import("../src/platform/database/connection");
    const { JobRepository } = await import("../src/contexts/production/infrastructure/persistence/job.repository");
    const modes = Object.fromEntries(STEP_KEYS.map((k) => [k, "auto"])) as Record<(typeof STEP_KEYS)[number], "auto">;
    const jobs = new JobRepository(db);
    for (const id of ["old-done", "old-voiced"]) {
      jobs.create({
        id,
        title: id,
        description: "",
        targetSec: 600,
        voice: "daniil",
        musicMode: "pick",
        musicTrack: null,
        musicDurationSec: null,
        modes,
      });
    }
    // Задачі «з минулого»: рядка нового кроку в них немає.
    sqlite.prepare("DELETE FROM job_steps WHERE key = 'storyboard'").run();
    sqlite.prepare("UPDATE job_steps SET status = 'done' WHERE job_id = 'old-done'").run();
    sqlite.prepare("UPDATE job_steps SET status = 'done' WHERE job_id = 'old-voiced' AND key IN ('script', 'voice')").run();
  });
  const { db } = await import("../src/platform/database/connection");
  const { JobStepRepository } = await import("../src/contexts/production/infrastructure/persistence/job-step.repository");
  steps = new JobStepRepository(db);
  steps.backfill();
});

describe("догін нового кроку", () => {
  it("відео пішло далі — крок пропущено", () => {
    expect(steps.get("old-done", "storyboard")?.status).toBe("skipped");
  });

  it("відео до кроку ще не дійшло — крок у черзі, на своєму місці", () => {
    expect(steps.get("old-voiced", "storyboard")?.status).toBe("pending");
    expect(steps.list("old-voiced").map((s) => s.key).slice(0, 4)).toEqual(["script", "voice", "storyboard", "music"]);
  });
});
