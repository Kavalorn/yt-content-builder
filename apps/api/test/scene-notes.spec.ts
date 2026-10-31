import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail } from "@ycb/contracts";
import { JobRepository } from "../src/contexts/production/infrastructure/persistence/job.repository";
import { JobStepRepository } from "../src/contexts/production/infrastructure/persistence/job-step.repository";
import { VideoAppDirectory } from "../src/contexts/production/infrastructure/video-apps/video-app.directory";
import { startApi, type Api } from "./harness";

/**
 * Опис сцен руками: режим задачі, у якому крок чекає тексту, і вставка в
 * картці кроку. Модель тут не кличеться ніде — конвеєр у тестах вимкнено.
 */

let api: Api;

const create = (body: Record<string, unknown>) =>
  api.send("POST", "/api/jobs", { title: "Опис руками", targetSec: 600, ...body });

const put = (id: string, text: unknown) => api.send("PUT", `/api/jobs/${id}/scene-notes`, { text });

/** Сценарій на диску, ніби крок 1 пройдено. */
function scripted(id: string) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-notes-"));
  const scriptPath = path.join(dir, "script-en.md");
  writeFileSync(scriptPath, "Перший блок.\n<--->\nДругий блок.\n");
  api.get(JobRepository).patchState(id, { videoNo: 41, scriptPath });
}

beforeAll(async () => {
  api = await startApi();
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("опис сцен руками", () => {
  it("режим «вручну» при створенні — позначка в стані задачі", async () => {
    const res = await create({ storyboardMode: "manual" });
    expect(res.status).toBe(201);
    expect((res.body as JobDetail).job.state).toMatchObject({ storyboardManual: true });

    const plain = await create({});
    expect((plain.body as JobDetail).job.state).not.toHaveProperty("storyboardManual");
  });

  it("до сценарію — 409, порожній текст — 400", async () => {
    const { job } = (await create({})).body as JobDetail;
    expect((await put(job.id, "## Block 1 — x")).status).toBe(409);
    scripted(job.id);
    expect((await put(job.id, "   ")).status).toBe(400);
    expect((await put(job.id, 42)).status).toBe(400);
  });

  it("крок, що чекав тексту, — файл, позначка, артефакти й далі в чергу", async () => {
    const { job } = (await create({ storyboardMode: "manual" })).body as JobDetail;
    scripted(job.id);
    api.get(JobStepRepository).setStatus(job.id, "storyboard", "awaiting_input");

    const text = "## Block 1 — Перший\nграфік\r\n\r\n## Block 2 — Другий\nлого";
    const res = await put(job.id, text);
    expect(res.status).toBe(200);

    const detail = res.body as JobDetail;
    const step = detail.steps.find((s) => s.key === "storyboard")!;
    expect(step.status).toBe("pending");
    expect(step.interacted).toBe(1);
    expect(detail.job.state).toMatchObject({ sceneNotesManual: true });

    const artifacts = step.artifacts;
    expect(artifacts).toMatchObject({ by: "manual", sections: 2, blocks: 2 });
    const file = artifacts.sceneNotesPath as string;
    const app = api.get(VideoAppDirectory).ofJob(api.get(JobRepository).get(job.id)!);
    expect(file).toBe(path.join(app.baseAssets, "yt-video-41", "scene-notes.md"));
    expect(readFileSync(file, "utf8")).toBe("## Block 1 — Перший\nграфік\n\n## Block 2 — Другий\nлого\n");
  });

  it("крок, що чекає «далі», лишається на паузі; поки крок працює — 409", async () => {
    const { job } = (await create({})).body as JobDetail;
    scripted(job.id);
    const steps = api.get(JobStepRepository);

    steps.setStatus(job.id, "storyboard", "waiting");
    const res = await put(job.id, "## Block 1 — свій");
    expect(res.status).toBe(200);
    expect((res.body as JobDetail).steps.find((s) => s.key === "storyboard")?.status).toBe("waiting");

    steps.setStatus(job.id, "storyboard", "running");
    expect((await put(job.id, "## Block 1 — ще")).status).toBe(409);
  });

  it("«перезапустити» опис сцен віддає вставлений моделі", async () => {
    const { job } = (await create({})).body as JobDetail;
    scripted(job.id);
    await put(job.id, "## Block 1 — свій");

    expect((await api.send("POST", `/api/jobs/${job.id}/retry`, { step: "storyboard" })).status).toBe(200);
    const state = api.get(JobRepository).state(job.id);
    expect(state.sceneNotesManual).toBeUndefined();
    expect(state.sceneNotesOwn).toBe(true);
  });
});
