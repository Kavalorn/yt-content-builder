import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail } from "@ycb/contracts";
import { ScenesPrompts } from "../src/contexts/production/application/prompts/scenes";
import { SceneProblems } from "../src/contexts/production/domain/scene-problem";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * «Виправити» на збої кроку сцен.
 *
 * Кнопка не пише тексту сама: сервер бере помилку з журналу кроку й ставить
 * крок у чергу з лагодженням, а модель отримує промпт лагодження з цією
 * помилкою. Тут — коли кнопку приймають, коли ні, і що бачить модель.
 * Черга в тестах не запускає конвеєр (`YCB_NO_PIPELINE`), тож моделі тут немає.
 */

let api: Api;
const at = FROZEN.getTime();
const ERROR =
  "кадр «act-01» не рендериться, отже і відео не збереться:\n\u001b[31mError: Could not find composition with ID Voxtral3\u001b[39m";

/** Тека каналу з композицією відео — або без неї. */
function videoApp(withComposition: boolean): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "ycb-scenes-repair-"));
  mkdirSync(path.join(root, "src", "voxtral-3"), { recursive: true });
  writeFileSync(path.join(root, "src", "Root.tsx"), "export const RemotionRoot = () => <></>;\n");
  if (withComposition) writeFileSync(path.join(root, "src", "voxtral-3", "Main.tsx"), "export const Main = () => null;\n");
  return root;
}

const repair = (job: string) => api.send("POST", `/api/jobs/${job}/scenes/repair`);

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const job = sqlite.prepare(
      `INSERT INTO jobs (id, title, target_sec, voice, slug, composition_id, video_app, status, state_json, created_at, updated_at)
       VALUES (?, 'Voxtral 3', 360, 'daniil', 'voxtral-3', 'Voxtral3', ?, ?, ?, ?, ?)`,
    );
    const state = JSON.stringify({ videoNo: 9, scenesAccepted: true });
    job.run("broken", videoApp(true), "failed", state, at, at);
    job.run("empty", videoApp(false), "failed", state, at, at);
    job.run("fine", videoApp(true), "done", state, at, at);

    const step = sqlite.prepare(
      `INSERT INTO job_steps (job_id, key, idx, mode, status, error) VALUES (?, ?, ?, 'auto', ?, ?)`,
    );
    for (const id of ["broken", "empty", "fine"]) {
      const failed = id !== "fine";
      step.run(id, "scenes", 4, failed ? "failed" : "done", failed ? ERROR : null);
      step.run(id, "render", 5, "pending", null);
    }
  });
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("«Виправити» на збої кроку сцен", () => {
  it("помилку з журналу кроку віддає моделі, крок — у чергу, режим не міняється", async () => {
    const res = await repair("broken");
    expect(res.status).toBe(200);
    const detail = res.body as JobDetail;
    // Текст — той, з яким крок упав, а не той, що надіслала панель.
    expect(detail.job.state.scenesRepair).toBe(ERROR);
    // «Виправити» — протилежне «прийняти як є»: виклики знову дозволені.
    expect(detail.job.state.scenesAccepted).toBeUndefined();
    const scenes = detail.steps.find((s) => s.key === "scenes")!;
    expect(scenes).toMatchObject({ status: "pending", error: null, mode: "auto" });
  });

  it("крок, що не падав, лагодити нема чого", async () => {
    const res = await repair("fine");
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: expect.stringContaining("не падав") });
  });

  it("без композиції на диску лагодити нема чого — крок треба пройти заново", async () => {
    const res = await repair("empty");
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: expect.stringContaining("композиції ще немає") });
  });
});

describe("промпт лагодження", () => {
  const brief = {
    title: "Voxtral 3",
    description: "",
    slug: "voxtral-3",
    compositionId: "Voxtral3",
    videoDir: "yt-video-9",
    assetsDir: "/app/base_assets/yt-video-9",
    scriptPath: "/app/base_assets/yt-video-9/script-en.md",
    toonPath: "/app/base_assets/yt-video-9/x.toon",
    timelineCsvPath: "/app/base_assets/yt-video-9/timeline.csv",
    srcDir: "/app/src/voxtral-3",
    voiceStatic: "audio/voxtral-3-voice.wav",
    bedStatic: "audio/voxtral-3-bed.mp3",
    bedVolume: 0.1,
    voiceSec: 366,
    outroSec: 7,
  };
  const facts = {
    sentences: [],
    sharedApi: "",
    leftovers: [],
    kit: { example: "tts-storytelling", plumbing: true, fileBound: [] },
    library: [],
  };
  const dialect = { read: "Read", write: "Write", edit: "Edit", bash: "Bash", web: "WebFetch" };

  it("за помилкою кроку — каже, звідки вона, і що лінт її може не бачити", () => {
    const text = ScenesPrompts.repair(brief, SceneProblems.fromStepError(ERROR), facts, dialect);
    expect(text).toContain("The last run of this step stopped with this error");
    expect(text).toContain("Error: Could not find composition with ID Voxtral3");
    expect(text).not.toContain("\u001b[");
    expect(text).toContain("may well pass already");
  });

  it("за реєстрацією — каже, що лінт пройшов, а Root.tsx композиції не має", () => {
    const text = ScenesPrompts.repair(brief, SceneProblems.registry("Voxtral3"), facts, dialect);
    expect(text).toContain("is not registered");
    expect(text).toContain('src/Root.tsx has no <Composition id="Voxtral3">');
  });

  it("будь-яке лагодження нагадує про реєстрацію в Root.tsx", () => {
    const text = ScenesPrompts.repair(brief, { source: "lint", text: "error TS2307" }, facts, dialect);
    expect(text).toContain("eslint + tsc over this channel's folder) reports");
    expect(text).toContain('src/Root.tsx must register this video as <Composition id="Voxtral3"');
  });
});
