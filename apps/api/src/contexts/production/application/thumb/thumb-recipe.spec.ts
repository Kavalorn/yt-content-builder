import type { ThumbTemplate } from "@ycb/contracts";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Job, JobState } from "../../domain/job";
import { NeedsInput, type StepContext } from "../pipeline/pipeline-step";
import { ThumbRecipe } from "./thumb-recipe";

// Кадр моделі → 1280×720 — це ffmpeg; тут важливо лише, що з чого робиться.
vi.mock("../../../../platform/ffmpeg", () => ({ toThumbPng: vi.fn(async () => {}) }));

const TEMPLATE: ThumbTemplate = {
  id: "t1",
  name: "Gemini",
  note: "",
  prompt: 'YouTube thumbnail. Top text: "{{title}}". Context: {{scenario}}',
  model: "google/gemini-3.1-flash-image",
  refs: ["F:/refs/bg.jpg"],
  params: { size: "1280x720" },
  options: {},
  count: 1,
  updatedAt: 0,
};

let stamp = 0;
const runner = {
  run: vi.fn(async (_recipe: unknown, run: { outDir: string; count: number }) => ({
    frames: Array.from({ length: run.count }, () => ({ file: `${run.outDir}/raw_${++stamp}_0.png`, cost: 0.02 })),
    spent: 0.02 * run.count,
  })),
};
const critic = { judge: vi.fn() };
const files = { promote: vi.fn(async (dir: string) => ({ png: `${dir}/thumb.png`, jpg: `${dir}/thumb.jpg` })) };
const variables = { values: vi.fn(async () => ({ title: "AGENTS ESCAPED", scenario: "a very long script" })) };
let claudeCheck = false;
const templates = { get: (id: string) => (id === "t1" ? TEMPLATE : null), claudeCheck: () => claudeCheck };

const recipe = new ThumbRecipe(templates as never, runner as never, variables as never, critic as never, files as never);
const PATHS = { outDir: "/out/thumbs/slug", png: "/out/thumbs/slug/thumb.png", jpg: "/out/thumbs/slug/thumb.jpg" };

function context(mode: "auto" | "confirm", state: JobState = { thumbTemplate: "t1" }) {
  const seen = { artifacts: null as Record<string, unknown> | null, cost: 0 };
  const ctx = {
    job: { id: "j1", title: "Treasure Hunt" } as Job,
    jobId: "j1",
    app: { root: "/app" },
    key: "thumb",
    signal: new AbortController().signal,
    mode,
    state: { ...state },
    patch(patch: JobState) {
      ctx.state = { ...ctx.state, ...patch };
    },
    log: vi.fn(),
    progress: vi.fn(),
    cost: (usd: number) => (seen.cost += usd),
    setArtifacts: (a: unknown) => (seen.artifacts = a as Record<string, unknown>),
  };
  return { ctx: ctx as unknown as StepContext & { state: JobState }, seen };
}

beforeEach(() => {
  vi.clearAllMocks();
  claudeCheck = false;
});

describe("крок мініатюри за шаблоном", () => {
  it("промпт шаблону зі змінними задачі — прямо моделі; кадр стає мініатюрою", async () => {
    const { ctx, seen } = context("confirm");
    await recipe.run(ctx, PATHS, TEMPLATE);

    expect(runner.run).toHaveBeenCalledWith(
      expect.objectContaining({
        model: TEMPLATE.model,
        prompt: 'YouTube thumbnail. Top text: "AGENTS ESCAPED". Context: a very long script',
        refs: TEMPLATE.refs,
      }),
      expect.objectContaining({ count: 1 }),
    );
    expect(ctx.state.thumbCandidates).toEqual([path.join(PATHS.outDir, `cand_or_${stamp}_0.png`)]);
    expect(ctx.state.thumbPick).toBe(0);
    expect(ctx.state.thumbPath).toBe(`${PATHS.outDir}/thumb.png`);
    expect(seen.cost).toBeCloseTo(0.02);
    expect((seen.artifacts?.recipe as { name: string }).name).toBe("Gemini");
    expect(critic.judge).not.toHaveBeenCalled();
  });

  it("догенерація: людина зберігає свій вибір, серія доростає", async () => {
    const { ctx } = context("confirm", { thumbTemplate: "t1", thumbCandidates: ["/a.png", "/b.png"], thumbPick: 1, thumbCount: 2 });
    await recipe.run(ctx, PATHS, TEMPLATE);
    expect(ctx.state.thumbCandidates).toHaveLength(4);
    expect(ctx.state.thumbPick).toBe(1);
    expect(ctx.state.thumbCount).toBeUndefined();
  });

  it("авто без перевірки — перший свіжий кадр, Клода не кличе", async () => {
    const { ctx } = context("auto", { thumbTemplate: "t1", thumbCandidates: ["/old.png"], thumbPick: 0 });
    await recipe.run(ctx, PATHS, TEMPLATE);
    expect(ctx.state.thumbPick).toBe(1);
    expect(critic.judge).not.toHaveBeenCalled();
  });

  it("авто з перевіркою — Клод звіряє напис без сценарію й просить ще пачку, поки не знайде", async () => {
    claudeCheck = true;
    critic.judge
      .mockResolvedValueOnce({ pick: null, reason: "BREKAS", promptFix: null })
      .mockResolvedValueOnce({ pick: 0, reason: "чисто", promptFix: null });
    const { ctx, seen } = context("auto");
    await recipe.run(ctx, PATHS, TEMPLATE);

    expect(critic.judge).toHaveBeenCalledTimes(2);
    const brief = critic.judge.mock.calls[0]![1] as { prompt: string; top: string | null };
    expect(brief.prompt).not.toContain("a very long script");
    expect(brief.top).toBe("AGENTS ESCAPED");
    expect(ctx.state.thumbCandidates).toHaveLength(2);
    expect(ctx.state.thumbPick).toBe(1);
    expect(seen.artifacts).toMatchObject({ auto: true, verdict: "чисто", rounds: 2 });
  });

  it("шаблон видалено — пауза з поясненням, а не Krea мовчки", () => {
    const { ctx } = context("confirm", { thumbTemplate: "gone" });
    expect(() => recipe.resolve(ctx)).toThrow(NeedsInput);
    expect(recipe.resolve(context("confirm", {}).ctx)).toBeNull();
  });
});
