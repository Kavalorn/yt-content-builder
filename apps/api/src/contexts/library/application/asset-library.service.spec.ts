import type { AssetFile, AssetSet } from "@ycb/contracts";
import { describe, expect, it } from "vitest";
import { AssetLibraryService } from "./asset-library.service";

const file = (name: string, aliases: string[]): AssetFile => ({
  name,
  path: `/lib/logos/${name}`,
  bytes: 1,
  aliases,
  auto: false,
  tags: [],
  categories: [],
  tone: null,
});

const SETS: AssetSet[] = [
  {
    id: "logos",
    name: "Логотипи",
    trigger: "mention",
    scenes: { on: true, prompt: "" },
    thumb: { on: true, prompt: "Keep the logo colors." },
    files: [
      file("openai.svg", ["OpenAI"]),
      file("amd.png", ["AMD"]),
      file("nvidia.png", ["NVIDIA"]),
      file("youtube.svg", ["YouTube"]),
    ],
  },
  {
    id: "brand",
    name: "Канал",
    trigger: "always",
    scenes: { on: false, prompt: "" },
    thumb: { on: true, prompt: "" },
    files: [file("devlogic.png", ["DevLogic"])],
  },
  {
    id: "off",
    name: "Вимкнений",
    trigger: "never",
    scenes: { on: true, prompt: "" },
    thumb: { on: true, prompt: "" },
    files: [file("amd-old.png", ["AMD"])],
  },
];

const library = new AssetLibraryService({ list: async () => SETS } as never);
const empty = { title: "", description: "", script: "" };

describe("бібліотека для мініатюри", () => {
  it("назви з напису в промпті — навіть без задачі; решта промпту не рахується", async () => {
    const plan = await library.thumbPlan(
      AssetLibraryService.thumbSources(empty, 'YouTube thumbnail. Top text: "Open AI". Bottom text: «AMD». with logos'),
    );
    // «YouTube thumbnail» — службове слово шаблону, а не напис: знака YouTube немає.
    expect(plan.found).toBe(3);
    expect(plan.sets.map((set) => set.files.map((f) => f.label))).toEqual([["AMD", "OpenAI"], ["DevLogic"]]);
  });

  it("набір «ніколи» не йде нікуди, хоч назву й знайдено", async () => {
    const src = { title: "AMD", description: "", sentences: [], script: "" };
    expect((await library.pick("thumb", src)).map((set) => set.id)).toEqual(["logos", "brand"]);
    expect((await library.pick("scenes", src)).map((set) => set.id)).toEqual(["logos"]);
  });

  it("назва задачі важить більше за згадку в промпті", async () => {
    const plan = await library.thumbPlan(
      AssetLibraryService.thumbSources({ ...empty, title: "NVIDIA is done" }, 'Text: "OpenAI vs NVIDIA"'),
    );
    expect(plan.sets[0]!.files.map((f) => f.label)).toEqual(["NVIDIA", "OpenAI"]);
  });

  it("у ліміт моделі — перші за вагою, крізь набори", async () => {
    const plan = await library.thumbPlan(AssetLibraryService.thumbSources(empty, '"OpenAI and AMD"'));
    const fit = AssetLibraryService.fit(plan, 2);
    expect(fit.found).toBe(3);
    expect(fit.sets.flatMap((set) => set.files.map((f) => f.label))).toEqual(["AMD", "OpenAI"]);
    expect(AssetLibraryService.fit(plan, 0).sets).toEqual([]);
  });

  it("референси нумеруються після своїх, промпт каже котра що", async () => {
    const lib = new AssetLibraryService({
      list: async () => SETS,
      raster: async (_set: string, f: AssetFile) => `${f.path}.png`,
    } as never);
    const plan = AssetLibraryService.fit(await lib.thumbPlan(AssetLibraryService.thumbSources(empty, '"AMD"')), 1);
    const refs = await lib.thumbRefs(plan, 2, undefined, () => {});
    expect(refs.refs).toEqual(["/lib/logos/amd.png.png"]);
    expect(refs.note).toContain("image 3 — AMD");
    expect(refs.note).toContain("Keep the logo colors.");
  });
});
