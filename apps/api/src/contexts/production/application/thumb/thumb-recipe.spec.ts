import type { ThumbTemplate } from "@ycb/contracts";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Job, JobState } from "../../domain/job";
import { NeedsInput, type StepContext } from "../pipeline/pipeline-step";
import { AssetLibraryService } from "../../../library/public-api";
import { ThumbRecipe } from "./thumb-recipe";

// Кадр моделі → 1280×720 — це ffmpeg; тут важливо лише, що з чого робиться.
vi.mock("../../../../platform/ffmpeg", () => ({ toThumbPng: vi.fn(async () => {}) }));
// Свої картинки задачі лежать на диску; «gone» — та, що зникла.
vi.mock("../../../../platform/files", async (original) => ({
  ...(await original<typeof import("../../../../platform/files")>()),
  exists: vi.fn(async (file: string) => !file.includes("gone")),
}));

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
  library: true,
  updatedAt: 0,
};

let stamp = 0;
let cap = 16;
const runner = {
  run: vi.fn(async (_recipe: unknown, run: { outDir: string; count: number }) => ({
    frames: Array.from({ length: run.count }, () => ({ file: `${run.outDir}/raw_${++stamp}_0.png`, cost: 0.02 })),
    spent: 0.02 * run.count,
  })),
  refCap: vi.fn(async () => cap),
};
const critic = { judge: vi.fn() };
const files = { promote: vi.fn(async (dir: string) => ({ png: `${dir}/thumb.png`, jpg: `${dir}/thumb.jpg` })) };
const variables = { values: vi.fn(async () => ({ title: "AGENTS ESCAPED", scenario: "a very long script" })) };
let claudeCheck = false;
/** Канал → типовий шаблон; `""` — задача без каналу. */
let defaults: Record<string, string> = {};
const templates = {
  get: (id: string | null) => (id === "t1" ? TEMPLATE : null),
  claudeCheck: () => claudeCheck,
  defaultId: (channel: string | null | undefined) => defaults[channel ?? ""] ?? null,
};

let picked: unknown[] = [];
// Справжні план і референси бібліотеки — підмінено лише те, що читає диск.
const assets = Object.assign(Object.create(AssetLibraryService.prototype) as AssetLibraryService, {
  pick: vi.fn(async () => picked),
  // SVG іде растровою копією, растровий файл — як є.
  raster: vi.fn(async (_set: string, file: { path: string }) =>
    file.path.endsWith(".svg") ? `${file.path}.png` : file.path,
  ),
});

const recipe = new ThumbRecipe(
  templates as never,
  runner as never,
  variables as never,
  critic as never,
  files as never,
  assets as never,
);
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
  defaults = {};
  picked = [];
  cap = 16;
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
      .mockResolvedValueOnce({ pick: null, reason: "BREKAS" })
      .mockResolvedValueOnce({ pick: 0, reason: "чисто" });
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

  it("файли бібліотеки — референсами після шаблонних; промпт каже, котра картинка що", async () => {
    picked = [
      {
        id: "logos",
        name: "Логотипи",
        trigger: "mention",
        prompt: "Put the logos small in a corner.",
        files: [
          { file: { name: "openai.svg", path: "/lib/logos/openai.svg" }, label: "OpenAI" },
          { file: { name: "anthropic.png", path: "/lib/logos/anthropic.png" }, label: "Anthropic" },
        ],
      },
    ];
    const { ctx, seen } = context("confirm");
    await recipe.run(ctx, PATHS, TEMPLATE);

    const sent = runner.run.mock.calls[0]![0] as { refs: string[]; prompt: string };
    expect(sent.refs).toEqual([...TEMPLATE.refs, "/lib/logos/openai.svg.png", "/lib/logos/anthropic.png"]);
    expect(sent.prompt).toContain("image 2 — OpenAI; image 3 — Anthropic");
    expect(sent.prompt).toContain("Put the logos small in a corner.");
    expect(seen.artifacts?.recipe).toMatchObject({ refs: 3, library: ["OpenAI", "Anthropic"], prompt: sent.prompt });
    // Бібліотеку шукали в назві, описі й сценарії задачі — і в написі з промпту, а не в усьому промпті.
    expect(assets.pick).toHaveBeenCalledWith(
      "thumb",
      expect.objectContaining({ title: "Treasure Hunt", script: "a very long script\n\nAGENTS ESCAPED" }),
    );
  });

  it("свій напис і дописка — у самий кінець промпту, після бібліотеки; напис шукають і в бібліотеці", async () => {
    picked = [
      {
        id: "logos",
        name: "Логотипи",
        trigger: "mention",
        prompt: "",
        files: [{ file: { name: "openai.png", path: "/lib/logos/openai.png" }, label: "OpenAI" }],
      },
    ];
    const { ctx, seen } = context("confirm", { thumbTemplate: "t1", thumbTop: "OPENAI LOST", thumbExtra: "No robots." });
    await recipe.run(ctx, PATHS, TEMPLATE);

    const sent = runner.run.mock.calls[0]![0] as { prompt: string };
    expect(sent.prompt).toMatch(/channel library[\s\S]*\n\nTop text, exactly as written[^\n]*"OPENAI LOST"\n\nNo robots\.$/);
    expect(sent.prompt).not.toContain("Bottom text");
    expect(seen.artifacts?.recipe).toMatchObject({ prompt: sent.prompt });
    expect(assets.pick).toHaveBeenCalledWith("thumb", expect.objectContaining({ script: expect.stringContaining("OPENAI LOST") }));
  });

  it("свої картинки — референсами одразу після шаблонних, раніше за бібліотеку; промпт каже, що з якою робити", async () => {
    picked = [
      {
        id: "logos",
        name: "Логотипи",
        trigger: "mention",
        prompt: "",
        files: [{ file: { name: "openai.png", path: "/lib/logos/openai.png" }, label: "OpenAI" }],
      },
    ];
    const own = path.join(PATHS.outDir, "refs");
    const { ctx } = context("confirm", {
      thumbTemplate: "t1",
      thumbImages: [
        { path: path.join(own, "a.png"), note: "Put this logo in the corner." },
        { path: path.join(own, "gone.png"), note: "lost" },
        { path: path.join(own, "b.jpg"), note: "" },
      ],
    });
    await recipe.run(ctx, PATHS, TEMPLATE);

    const sent = runner.run.mock.calls[0]![0] as { refs: string[]; prompt: string; roots: string[] };
    expect(sent.refs).toEqual([...TEMPLATE.refs, path.join(own, "a.png"), path.join(own, "b.jpg"), "/lib/logos/openai.png"]);
    expect(sent.roots).toEqual([own]);
    expect(sent.prompt).toContain("image 4 — OpenAI");
    expect(sent.prompt).toContain("\nImage 2: Put this logo in the corner.\nImage 3: an extra reference image.");
    expect(sent.prompt).not.toContain("lost");
    expect(ctx.log).toHaveBeenCalledWith(expect.stringContaining("gone.png"), "warn");
  });

  it("ліміт моделі: свої картинки займають місця раніше за бібліотеку, зайві не йдуть і в промпті не згадуються", async () => {
    cap = 2;
    picked = [
      {
        id: "logos",
        name: "Логотипи",
        trigger: "mention",
        prompt: "",
        files: [{ file: { name: "openai.png", path: "/lib/logos/openai.png" }, label: "OpenAI" }],
      },
    ];
    const own = path.join(PATHS.outDir, "refs");
    const { ctx } = context("confirm", {
      thumbTemplate: "t1",
      thumbImages: [
        { path: path.join(own, "a.png"), note: "first" },
        { path: path.join(own, "b.png"), note: "second" },
      ],
    });
    await recipe.run(ctx, PATHS, TEMPLATE);

    const sent = runner.run.mock.calls[0]![0] as { refs: string[]; prompt: string };
    expect(sent.refs).toEqual([...TEMPLATE.refs, path.join(own, "a.png")]);
    expect(sent.prompt).toContain("Image 2: first");
    expect(sent.prompt).not.toContain("second");
    expect(ctx.log).toHaveBeenCalledWith(expect.stringContaining("не влізло 1"), "warn");
    expect(ctx.log).toHaveBeenCalledWith(expect.stringContaining("шаблон зі своїми картинками займає всі"), "warn");
  });

  it("без свого напису й дописки промпт — рівно шаблон", () => {
    expect(ThumbRecipe.addendum({ thumbTop: "  ", thumbExtra: "" }).text).toBe("");
  });

  it("суддя звіряє свій рядок, а рядок шаблону — лише там, де свого немає", async () => {
    claudeCheck = true;
    critic.judge.mockResolvedValueOnce({ pick: 0, reason: "чисто" });
    const { ctx } = context("auto", { thumbTemplate: "t1", thumbBottom: "AND NOBODY NOTICED" });
    await recipe.run(ctx, PATHS, TEMPLATE);

    const brief = critic.judge.mock.calls[0]![1] as { prompt: string; top: string | null; bottom: string | null };
    expect(brief.top).toBe("AGENTS ESCAPED");
    expect(brief.bottom).toBe("AND NOBODY NOTICED");
    expect(brief.prompt).toContain('Bottom text, exactly as written (it replaces any bottom text described above): "AND NOBODY NOTICED"');
  });

  it("«З бібліотеки» в шаблоні знято — лише його референси, бібліотеку навіть не шукають", async () => {
    picked = [
      {
        id: "logos",
        name: "Логотипи",
        trigger: "mention",
        prompt: "Put the logos small in a corner.",
        files: [{ file: { name: "openai.png", path: "/lib/logos/openai.png" }, label: "OpenAI" }],
      },
    ];
    const { ctx, seen } = context("confirm");
    await recipe.run(ctx, PATHS, { ...TEMPLATE, library: false });

    const sent = runner.run.mock.calls[0]![0] as { refs: string[]; prompt: string };
    expect(sent.refs).toEqual(TEMPLATE.refs);
    expect(sent.prompt).not.toContain("channel library");
    expect(assets.pick).not.toHaveBeenCalled();
    expect(seen.artifacts?.recipe).toMatchObject({ refs: 1, library: [] });
    expect(ctx.log).toHaveBeenCalledWith(expect.stringContaining("«З бібліотеки» в шаблоні знято"));
  });

  it("ліміт моделі: шаблон уже займає всі місця — бібліотека не йде, про це рядок у журналі", async () => {
    cap = 1;
    picked = [
      {
        id: "logos",
        name: "Логотипи",
        trigger: "mention",
        prompt: "",
        files: [{ file: { name: "openai.png", path: "/lib/logos/openai.png" }, label: "OpenAI" }],
      },
    ];
    const { ctx } = context("confirm");
    await recipe.run(ctx, PATHS, TEMPLATE);

    const sent = runner.run.mock.calls[0]![0] as { refs: string[]; prompt: string };
    expect(sent.refs).toEqual(TEMPLATE.refs);
    expect(sent.prompt).not.toContain("channel library");
    expect(ctx.log).toHaveBeenCalledWith(expect.stringContaining("шаблон займає всі"), "warn");
  });

  it("свій шаблон видалено — пауза з поясненням, а не чужий шаблон мовчки", () => {
    defaults = { "": "t1" };
    const { ctx } = context("confirm", { thumbTemplate: "gone" });
    expect(() => recipe.resolve(ctx)).toThrow(NeedsInput);
  });

  it("свого шаблону немає — типовий; немає й типового — пауза", () => {
    const { ctx } = context("confirm", {});
    expect(() => recipe.resolve(ctx)).toThrow(NeedsInput);
    defaults = { "": "t1" };
    expect(recipe.resolve(ctx)).toBe(TEMPLATE);
    expect(ctx.log).toHaveBeenCalledWith(expect.stringContaining("беру типовий «Gemini»"));
  });

  it("типовий — каналу задачі: шаблон сусіднього каналу не береться", () => {
    const { ctx } = context("confirm", {});
    ctx.job = { ...ctx.job, channel_id: "UC-stoic" };
    defaults = { "UC-dev": "t1" };
    expect(() => recipe.resolve(ctx)).toThrow(NeedsInput);
    defaults = { "UC-dev": "t1", "UC-stoic": "t1" };
    expect(recipe.resolve(ctx)).toBe(TEMPLATE);
  });
});
