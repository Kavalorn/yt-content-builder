import { beforeAll, describe, expect, it } from "vitest";
import { prepareDb } from "./harness";

/**
 * Перейменований голос: задачі йдуть слідом. Регістр не розрізняють ні тека
 * голосу на Windows, ні `voiceUsage` — а `lower()` у SQLite кирилиці не знає.
 */

type Jobs = import("../src/contexts/production/infrastructure/persistence/job.repository").JobRepository;

let jobs: Jobs;

beforeAll(async () => {
  const { STEP_KEYS } = await import("../src/platform/config");
  const { JobRepository } = await import("../src/contexts/production/infrastructure/persistence/job.repository");
  const { db } = await import("../src/platform/database/connection");
  await prepareDb();
  jobs = new JobRepository(db);

  const modes = Object.fromEntries(STEP_KEYS.map((k) => [k, "auto"])) as Record<(typeof STEP_KEYS)[number], "auto">;
  for (const [id, voice] of [
    ["a", "Даня"],
    ["b", "даня"],
    ["c", "daniil"],
  ]) {
    jobs.create({
      id: id!,
      title: id!,
      description: "",
      targetSec: 600,
      voice: voice!,
      musicMode: "pick",
      musicTrack: null,
      musicDurationSec: null,
      modes,
    });
  }
});

describe("JobRepository.retargetVoice", () => {
  it("переводить задачі на нове ім'я без огляду на регістр, кирилиця теж", () => {
    jobs.retargetVoice("ДАНЯ", "Danya_hq");
    const usage = jobs.voiceUsage();
    expect(usage.get("danya_hq")?.total).toBe(2);
    expect(usage.has("даня")).toBe(false);
    expect(usage.get("daniil")?.total).toBe(1);
  });
});
