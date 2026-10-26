import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Job, JobState } from "../../../domain/job";
import type { SceneProblem } from "../../../domain/scene-problem";
import type { RemotionCli } from "../../../infrastructure/remotion/remotion-cli";
import type { SceneAuthor } from "../../scenes/scene-author";
import { SceneWorkspace } from "../../scenes/scene-workspace";
import type { StepContext } from "../pipeline-step";
import { ScenesStep } from "./scenes.step";

/**
 * Крок сцен після обриву й після кнопки «Виправити».
 *
 * Випадок, з якого все почалось: виклик обірвався на ліміті посеред роботи,
 * лагодження після нього довело лінт до зеленого, але композицію так ніхто й
 * не зареєстрував у `Root.tsx` — і рендер упав з «Could not find composition».
 * Модель і лінт тут підставні: перевіряється, що крок їм каже.
 */

function setup(state: JobState, opts: { registeredAfter: number }) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-scenes-step-"));
  const srcDir = path.join(dir, "src", "voxtral-3");
  mkdirSync(srcDir, { recursive: true });
  writeFileSync(path.join(srcDir, "Main.tsx"), "export const Main = () => null;\n");

  const repairs: SceneProblem[] = [];
  const session = {
    compose: vi.fn(),
    fix: vi.fn(),
    repair: vi.fn(async (problem: SceneProblem) => {
      repairs.push(problem);
      return null;
    }),
  };
  let checks = 0;
  const workspace = {
    brief: () => ({ slug: "voxtral-3", compositionId: "Voxtral3", srcDir, voiceSec: 366, outroSec: 7 }),
    acts: async () => [{ id: 1, start: 0, end: 366, text: "" }],
    facts: async () => ({ sentences: [], kit: { fileBound: [] }, library: [] }),
    sceneFiles: async () => [],
    registered: async () => checks++ >= opts.registeredAfter,
  } as unknown as SceneWorkspace;
  const author = { open: () => session } as unknown as SceneAuthor;
  const cli = { lint: vi.fn(async () => ({ ok: true, output: "" })) } as unknown as RemotionCli;

  const logs: string[] = [];
  const live: Record<string, unknown> = { voiceSec: 366, videoNo: 9, ...state };
  const ctx = {
    job: { slug: "voxtral-3", composition_id: "Voxtral3" } as Job,
    jobId: "j",
    app: { src: path.join(dir, "src"), out: path.join(dir, "out") },
    key: "scenes",
    signal: new AbortController().signal,
    mode: "auto",
    state: live,
    patch(patch: JobState) {
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined) delete live[key];
        else live[key] = value;
      }
    },
    log: (message: string) => logs.push(message),
    progress: () => {},
    cost: () => {},
    setArtifacts: () => {},
  } as unknown as StepContext;

  const done = SceneWorkspace.donePath(ctx.app, "voxtral-3");
  return { step: new ScenesStep(workspace, author, cli), ctx, repairs, logs, done };
}

describe("крок сцен", () => {
  it("лінт зелений, а композиції в Root.tsx немає — це теж лагодиться, і лише тоді крок готовий", async () => {
    const { step, ctx, repairs, done } = setup({}, { registeredAfter: 1 });
    expect(await step.isDone(ctx)).toBe(false);
    await step.run(ctx);
    expect(repairs).toEqual([{ source: "registry", text: expect.stringContaining('<Composition id="Voxtral3">') }]);
    expect(existsSync(done)).toBe(true);
    expect(await step.isDone(ctx)).toBe(true);
  });

  it("незареєстрована після двох лагоджень — крок падає словами про реєстрацію й готовим не стає", async () => {
    const { step, ctx, repairs, done } = setup({}, { registeredAfter: 99 });
    await expect(step.run(ctx)).rejects.toThrow(/не зареєстровано в Root\.tsx після 2 спроб/);
    expect(repairs).toHaveLength(2);
    expect(existsSync(done)).toBe(false);
  });

  it("позначка минулого заходу знімається на старті: обірвана правка не стане зробленим кроком", async () => {
    const { step, ctx, done } = setup({}, { registeredAfter: 99 });
    mkdirSync(path.dirname(done), { recursive: true });
    writeFileSync(done, "учора\n");
    await expect(step.run(ctx)).rejects.toThrow();
    expect(await step.isDone(ctx)).toBe(false);
  });

  it("«Виправити»: помилку минулого заходу модель отримує без кольорів термінала, і вона знімається", async () => {
    const error = "рендер упав:\n\u001b[31mCould not find composition\u001b[39m";
    const { step, ctx, repairs } = setup({ scenesRepair: error }, { registeredAfter: 0 });
    await step.run(ctx);
    expect(repairs).toEqual([{ source: "error", text: "рендер упав:\nCould not find composition" }]);
    expect(ctx.state.scenesRepair).toBeUndefined();
  });

  it("прийнята як є композиція лагодження за помилкою не кличе", async () => {
    const { step, ctx, repairs, logs } = setup({ scenesRepair: "щось упало", scenesAccepted: true }, { registeredAfter: 0 });
    await step.run(ctx);
    expect(repairs).toHaveLength(0);
    expect(logs.some((l) => l.includes("лагодження за помилкою цього разу не кличу"))).toBe(true);
    expect(ctx.state.scenesRepair).toBeUndefined();
  });
});
