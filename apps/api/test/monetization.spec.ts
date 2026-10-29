import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Монетизація викладеного відео.
 *
 * YouTube API її не вмикає, тому після вивантаження крок публікації дає
 * посилання на вкладку монетизації в Studio й не закривається, доки людина не
 * позначить, що ввімкнула, — або що для цього відео її не буде. Тут перевіряється
 * сама позначка й те, що закрити задачу без неї не вийде. До YouTube ці дії не
 * ходять зовсім: позначка — слово людини, а не запит.
 */

let api: Api;
const at = FROZEN.getTime();
const STUDIO = "https://studio.youtube.com/video/vid-1/monetization";

const state = (job: string) =>
  JSON.parse((api.sqlite.prepare("SELECT state_json FROM jobs WHERE id = ?").get(job) as { state_json: string }).state_json);
const publishOf = async (job: string) =>
  ((await api.ask(`/api/jobs/${job}`)).body as JobDetail).steps.find((s) => s.key === "publish")!;

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const job = sqlite.prepare(
      `INSERT INTO jobs (id, title, target_sec, voice, state_json, created_at, updated_at) VALUES (?, ?, 360, 'daniil', ?, ?, ?)`,
    );
    const step = sqlite.prepare(
      `INSERT INTO job_steps (job_id, key, idx, mode, status, artifacts_json) VALUES (?, ?, ?, ?, ?, ?)`,
    );
    const uploaded = (monetize: boolean) =>
      JSON.stringify({ publishVideoId: "vid-1", publishUrl: "https://www.youtube.com/watch?v=vid-1", publishMonetize: monetize });
    const artifacts = (monetize: object | null) =>
      JSON.stringify({ videoId: "vid-1", url: "https://www.youtube.com/watch?v=vid-1", monetize });

    // Монетизацію просили — блок чекає позначки.
    for (const id of ["asked", "declined"]) {
      job.run(id, id, uploaded(true), at, at);
      step.run(id, "publish", 8, "confirm", "waiting", artifacts({ wanted: true, at: null, studioUrl: STUDIO }));
    }
    // Викладене до монетизації: блоку немає, і закривати нічого не заважає.
    job.run("before", "before", uploaded(true), at, at);
    step.run("before", "publish", 8, "confirm", "waiting", artifacts(null));
    // Ще не викладене — позначати нема чого.
    job.run("draft", "draft", "{}", at, at);
    step.run("draft", "publish", 8, "confirm", "awaiting_input", "{}");
  });
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("монетизація після вивантаження", () => {
  it("без позначки задача не закривається", async () => {
    const res = await api.send("POST", "/api/jobs/asked/approve", { step: "publish" });
    expect(res.status).toBe(409);
    expect(JSON.stringify(res.body)).toContain("монетизацію не позначено");
    expect((await publishOf("asked")).status).toBe("waiting");
  });

  it("позначка «увімкнено» лягає в стан і на панель — і задача закривається", async () => {
    const res = await api.send("POST", "/api/jobs/asked/publish", { action: "monetized", monetize: true });
    expect(res.status).toBeLessThan(300);

    expect(state("asked")).toMatchObject({ publishMonetize: true, publishMonetizedAt: at });
    const step = await publishOf("asked");
    expect(step.artifacts).toMatchObject({ monetize: { wanted: true, at, studioUrl: STUDIO } });

    const approve = await api.send("POST", "/api/jobs/asked/approve", { step: "publish" });
    expect(approve.status).toBeLessThan(300);
    expect((await publishOf("asked")).status).toBe("done");
  });

  it("«без монетизації» — теж відповідь: задача закривається без неї", async () => {
    await api.send("POST", "/api/jobs/declined/publish", { action: "monetized", monetize: false });
    expect(state("declined").publishMonetize).toBe(false);
    expect(state("declined").publishMonetizedAt).toBeUndefined();
    expect((await publishOf("declined")).artifacts).toMatchObject({ monetize: { wanted: false, at: null } });

    const approve = await api.send("POST", "/api/jobs/declined/approve", { step: "publish" });
    expect(approve.status).toBeLessThan(300);
  });

  it("відео, викладені до монетизації, закриваються як раніше", async () => {
    const approve = await api.send("POST", "/api/jobs/before/approve", { step: "publish" });
    expect(approve.status).toBeLessThan(300);
  });

  it("до вивантаження позначати нема чого", async () => {
    const res = await api.send("POST", "/api/jobs/draft/publish", { action: "monetized", monetize: true });
    expect(res.status).toBe(409);
    expect(JSON.stringify(res.body)).toContain("ще не на каналі");
  });
});
