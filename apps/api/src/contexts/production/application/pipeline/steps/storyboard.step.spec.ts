import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Job, JobState } from "../../../domain/job";
import { NeedsInput, type StepContext } from "../pipeline-step";
import { StoryboardStep } from "./storyboard.step";

/**
 * Крок «Сценарій сцен»: опис сцен для вставленого руками тексту. Модель
 * підставна — справжній `claude` тут не запускається.
 */

const SCRIPT = "Перший акт про те, що змінилось.\n<--->\nДругий акт про те, чому це важливо.\n";
const NOTES = "## Block 1 — Перший акт\nPoint: a\n\n## Block 2 — Другий акт\nPoint: b";

function setup(state: JobState, reply = NOTES) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-storyboard-"));
  const assets = path.join(dir, "base_assets", "yt-video-5");
  mkdirSync(assets, { recursive: true });
  const scriptPath = path.join(assets, "script-en.md");
  writeFileSync(scriptPath, SCRIPT);
  const notesPath = path.join(assets, "scene-notes.md");

  const calls = { call: vi.fn(async () => ({ result: reply })) };
  const logs: string[] = [];
  let artifacts: Record<string, unknown> = {};
  const live: Record<string, unknown> = { videoNo: 5, scriptPath, ...state };
  const ctx = {
    job: { title: "Local TTS", description: "" } as Job,
    jobId: "j",
    app: { root: dir, baseAssets: path.join(dir, "base_assets") },
    key: "storyboard",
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
    setArtifacts: (a: unknown) => {
      artifacts = a as Record<string, unknown>;
    },
  } as unknown as StepContext;

  const step = new StoryboardStep(calls as never);
  return { step, ctx, calls, notesPath, live, logs, artifacts: () => artifacts };
}

describe("крок «Сценарій сцен»", () => {
  it("опис від сценариста лишається — моделі не кличемо", async () => {
    const t = setup({});
    writeFileSync(t.notesPath, NOTES);

    await t.step.run(t.ctx);

    expect(t.calls.call).not.toHaveBeenCalled();
    expect(readFileSync(t.notesPath, "utf8")).toBe(NOTES);
    expect(t.artifacts()).toMatchObject({ by: "script", sections: 2 });
  });

  it("опису немає — пише з тексту; вступ і огорожу коду з відповіді зрізає", async () => {
    const t = setup({}, `Here are the notes:\n\n\`\`\`markdown\n${NOTES}\n\`\`\`\n`);

    await t.step.run(t.ctx);

    const prompt = (t.calls.call.mock.calls[0] as unknown[])[3] as { prompt: string; tools: string };
    expect(prompt.tools).toBe("none");
    expect(prompt.prompt).toContain("[Block 2]\nДругий акт про те, чому це важливо.");
    expect(prompt.prompt).toContain("2 sections");
    expect(readFileSync(t.notesPath, "utf8")).toBe(`${NOTES}\n`);
    expect(t.live.sceneNotesOwn).toBe(true);
    expect(t.artifacts()).toMatchObject({ by: "model", sections: 2, blocks: 2 });
  });

  it("свій опис минулого прогону — пише наново", async () => {
    const t = setup({ sceneNotesOwn: true });
    writeFileSync(t.notesPath, "## Block 1 — учорашнє\n");

    await t.step.run(t.ctx);

    expect(t.calls.call).toHaveBeenCalledOnce();
    expect(readFileSync(t.notesPath, "utf8")).toBe(`${NOTES}\n`);
  });

  it("опис, вставлений руками, лишається — моделі не кличемо", async () => {
    const t = setup({ sceneNotesManual: true });
    writeFileSync(t.notesPath, "## Block 1 — свій\nкадр з графіком\n");

    await t.step.run(t.ctx);

    expect(t.calls.call).not.toHaveBeenCalled();
    expect(readFileSync(t.notesPath, "utf8")).toBe("## Block 1 — свій\nкадр з графіком\n");
    expect(t.artifacts()).toMatchObject({ by: "manual", sections: 1 });
  });

  it("ручний режим — чекає тексту, а опис сценариста стає заготовкою", async () => {
    const t = setup({ storyboardManual: true });
    writeFileSync(t.notesPath, NOTES);

    await expect(t.step.run(t.ctx)).rejects.toBeInstanceOf(NeedsInput);

    expect(t.calls.call).not.toHaveBeenCalled();
    expect(t.artifacts()).toMatchObject({ sceneNotesPath: t.notesPath, blocks: 2, manual: true });
  });

  it("ручний режим без опису на диску — теж чекає, заготовки немає", async () => {
    const t = setup({ storyboardManual: true });

    await expect(t.step.run(t.ctx)).rejects.toBeInstanceOf(NeedsInput);

    expect(t.calls.call).not.toHaveBeenCalled();
    expect(t.artifacts()).toMatchObject({ blocks: 2, manual: true });
    expect(t.artifacts().sceneNotesPath).toBeUndefined();
  });

  it("ручний режим, опис уже вставлено — іде далі", async () => {
    const t = setup({ storyboardManual: true, sceneNotesManual: true });
    writeFileSync(t.notesPath, NOTES);

    await t.step.run(t.ctx);

    expect(t.calls.call).not.toHaveBeenCalled();
    expect(t.artifacts()).toMatchObject({ by: "manual", sections: 2 });
  });

  it("відповідь без розділів — помилка, файл не з'являється", async () => {
    const t = setup({}, "Sorry, I can't help with that.");

    await expect(t.step.run(t.ctx)).rejects.toThrow("модель не повернула опис сцен");
    expect(existsSync(t.notesPath)).toBe(false);
    expect(t.live.sceneNotesOwn).toBeUndefined();
  });
});
