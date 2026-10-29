import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail, JobSummary } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Назва в картці публікації — це й назва задачі.
 *
 * Правка назви на кроці публікації має дійти до шапки задачі й списку, а не
 * лишитись лише в картці: інакше в задачах висить робоча назва, якої на
 * каналі немає. Тека відео від цього не перейменовується — slug сталий.
 */

let api: Api;
const at = FROZEN.getTime();

const detail = async (job: string) => (await api.ask(`/api/jobs/${job}`)).body as JobDetail;
const save = (job: string, body: object) => api.send("POST", `/api/jobs/${job}/publish`, { action: "save", ...body });

beforeAll(async () => {
  api = await startApi((sqlite) => {
    sqlite
      .prepare(
        `INSERT INTO jobs (id, title, slug, target_sec, voice, state_json, created_at, updated_at) VALUES (?, ?, ?, 360, 'daniil', '{}', ?, ?)`,
      )
      .run("card", "Робоча назва", "robocha-nazva", at, at);
    sqlite
      .prepare(
        `INSERT INTO job_steps (job_id, key, idx, mode, status, artifacts_json) VALUES ('card', 'publish', 8, 'confirm', 'awaiting_input', '{}')`,
      )
      .run();
  });
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("назва задачі йде за карткою", () => {
  it("збережена назва — у шапці задачі й у списку; тека та сама", async () => {
    const res = await save("card", { title: "  Qwen on a laptop: how fast is it  " });
    expect(res.status).toBeLessThan(300);

    const fresh = res.body as JobDetail;
    expect(fresh.job.title).toBe("Qwen on a laptop: how fast is it");
    expect(fresh.job.slug).toBe("robocha-nazva");
    expect((await detail("card")).job.title).toBe("Qwen on a laptop: how fast is it");

    const list = (await api.ask("/api/jobs")).body as JobSummary[];
    expect(list.find((j) => j.id === "card")?.title).toBe("Qwen on a laptop: how fast is it");
  });

  it("правка інших полів назви задачі не чіпає", async () => {
    await save("card", { description: "Новий опис" });
    expect((await detail("card")).job.title).toBe("Qwen on a laptop: how fast is it");
  });

  it("порожня назва не стирає назви задачі", async () => {
    const res = await save("card", { title: "   " });
    expect((await detail("card")).job.title).toBe("Qwen on a laptop: how fast is it");
    // Картка без назви — її власна проблема, а не привід лишити задачу безіменною.
    expect(res.status).toBeLessThan(500);
  });
});
