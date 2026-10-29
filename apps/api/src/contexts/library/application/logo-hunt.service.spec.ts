import { readdir, rm } from "node:fs/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LogoHunt } from "@ycb/contracts";
import type { ModelCallService } from "../../assistant/public-api";
import { AssetSetDirectory } from "../infrastructure/asset-sets/asset-set.directory";
import { LogoHuntStore } from "../infrastructure/logos/logo-hunt.store";
import type { LogoSources } from "../infrastructure/logos/logo-sources";
import { LIBRARY_HUNT, LogoHuntService } from "./logo-hunt.service";

/**
 * Інші знаки замість відкинутих.
 *
 * Бібліотека й пошуки справжні — у тимчасовій теці (`YCB_LIBRARY_DIR` із
 * `setup.ts`), а Claude і мережа підмінені. Головне: у бібліотеку нічого не
 * йде без вибору людини, а показане й не взяте вдруге не приходить.
 */

const SVG = (fill: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg"><path fill="${fill}" d="M0 0h1v1z"/></svg>`);

const reply = (brands: unknown[]) => ({
  result: `Знайшов:\n${JSON.stringify({ brands })}`,
  costUsd: 0,
  durationMs: 10,
  sessionId: null,
  numTurns: 1,
  usage: { input: 1, output: 1, cacheWrite: 0, cacheRead: 0 },
  model: "claude-sonnet-5",
});

/** Мережа: адреса → картинка; чого тут немає — «відповів 404». */
const web: Record<string, Buffer> = {
  "https://a.test/white.svg": SVG("#ffffff"),
  "https://a.test/green.svg": SVG("#00ff00"),
  "https://a.test/same.svg": SVG("#000000"),
};

const calls = { call: vi.fn() };
const sources = { image: vi.fn() };
const dir = new AssetSetDirectory();
const store = new LogoHuntStore();
const service = new LogoHuntService(calls as unknown as ModelCallService, dir, sources as unknown as LogoSources, store);

beforeEach(async () => {
  await rm(dir.root, { recursive: true, force: true });
  calls.call.mockReset();
  sources.image.mockReset().mockImplementation(async (url: string) => {
    const bytes = web[url];
    if (!bytes) throw new Error("a.test відповів 404");
    return { name: url.split("/").pop()!, size: bytes.length, bytes };
  });
});

async function logos(files: Record<string, string[]>): Promise<string> {
  const id = await dir.create({ name: "Логотипи", trigger: "mention", scenes: { on: true, prompt: "" } });
  for (const [name, aliases] of Object.entries(files)) {
    const saved = await dir.saveFile(id, { name, size: 0, bytes: SVG("#000000") });
    if (aliases.length) await dir.setAliases(id, saved, aliases);
  }
  return id;
}

/** Пошук іде у фоні — чекаємо, поки він дійде до кінця. */
async function settled(id: string): Promise<LogoHunt> {
  for (let i = 0; i < 200; i++) {
    const hunt = await service.get(id);
    if (hunt && hunt.status !== "running") return hunt;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error("пошук не закінчився");
}

describe("інші знаки", () => {
  it("кандидати — у тимчасову теку; вибраний стає на місце старого з тими самими назвами", async () => {
    const set = await logos({ "openai.svg": ["OpenAI", "G P T"] });
    calls.call.mockResolvedValue(
      reply([{ id: 1, logos: [{ url: "https://a.test/white.svg", note: "білий" }, { url: "https://a.test/green.svg" }] }]),
    );

    const started = await service.start(await service.targetsOf([{ set, name: "openai.svg" }]), "темний на темному", LIBRARY_HUNT);
    expect(started.status).toBe("running");
    const hunt = await settled(started.id);
    expect(hunt.items[0]!.candidates.map((c) => [c.id, c.note])).toEqual([
      ["1-1", "білий"],
      ["1-2", ""],
    ]);
    // До вибору бібліотека та сама.
    expect((await dir.get(set))!.files.map((f) => f.name)).toEqual(["openai.svg"]);
    expect(calls.call.mock.calls[0]![3].prompt).toContain("темний на темному");
    expect(calls.call.mock.calls[0]![3].web).toBe(true);

    await service.apply(hunt.id, { "0": "1-1" }, null);
    const file = (await dir.get(set))!.files.find((f) => f.name === "openai.svg")!;
    expect(file.aliases).toEqual(["OpenAI", "G P T"]);
    expect(await service.list(null)).toEqual([]);
    // Не взятий зелений — у відкинутих: його адреса більше не завантажується.
    expect(await store.rejected("openai")).toMatchObject({ urls: ["https://a.test/green.svg"] });
  });

  it("не картинку й копію відкинутого файлу не показує, а каже чому", async () => {
    const set = await logos({ "nvidia.svg": ["NVIDIA"] });
    calls.call.mockResolvedValue(reply([{ id: 1, logos: [{ url: "https://a.test/same.svg" }, { url: "https://a.test/page" }] }]));

    const started = await service.start(await service.targetsOf([{ set, name: "nvidia.svg" }]), "", LIBRARY_HUNT);
    const [item] = (await settled(started.id)).items;
    expect(item!.candidates).toEqual([]);
    expect(item!.why).toBe("a.test: a.test відповів 404");
  });

  it("що вже відкидали — не завантажує й називає Claude", async () => {
    const set = await logos({ "openai.svg": ["OpenAI"] });
    await store.reject("openai", { urls: ["https://a.test/white.svg"], hashes: [] });
    calls.call.mockResolvedValue(reply([{ id: 1, logos: [{ url: "https://a.test/white.svg" }, { url: "https://a.test/green.svg" }] }]));

    const started = await service.start(await service.targetsOf([{ set, name: "openai.svg" }]), "", LIBRARY_HUNT);
    const [item] = (await settled(started.id)).items;
    expect(item!.candidates.map((c) => c.url)).toEqual(["https://a.test/green.svg"]);
    expect(sources.image).toHaveBeenCalledTimes(1);
    expect(calls.call.mock.calls[0]![3].prompt).toContain("#1: https://a.test/white.svg");
  });

  it("бренд без знаку — новий файл у наборі логотипів з назвами з тексту", async () => {
    const set = await logos({});
    calls.call.mockResolvedValue(reply([{ id: 1, logos: [{ url: "https://a.test/white.svg" }] }]));

    const started = await service.start([{ brand: "Mistral AI", aliases: ["Mistral"], set: null, file: null }], "", LIBRARY_HUNT);
    const hunt = await settled(started.id);
    const { replaced } = await service.apply(hunt.id, { "0": "1-1" }, null);
    expect(replaced).toEqual([{ brand: "Mistral AI", file: expect.objectContaining({ set, name: "mistralai.svg" }) }]);
    expect((await dir.get(set))!.files.find((f) => f.name === "mistralai.svg")?.aliases).toEqual(["Mistral AI", "Mistral"]);
  });

  it("без вибору й з «шукати ще» — бібліотека як була, а той самий бренд шукається знову", async () => {
    const set = await logos({ "openai.svg": ["OpenAI"] });
    calls.call.mockResolvedValue(reply([{ id: 1, logos: [{ url: "https://a.test/white.svg" }] }]));
    const first = await settled((await service.start(await service.targetsOf([{ set, name: "openai.svg" }]), "", LIBRARY_HUNT)).id);

    calls.call.mockResolvedValue(reply([{ id: 1, logos: [{ url: "https://a.test/white.svg" }, { url: "https://a.test/green.svg" }] }]));
    const { replaced, next } = await service.apply(first.id, {}, { owner: LIBRARY_HUNT, note: "потрібен лише знак" });
    expect(replaced).toEqual([]);
    const second = await settled(next!.id);
    expect(second.note).toBe("потрібен лише знак");
    expect(second.items[0]!.candidates.map((c) => c.url)).toEqual(["https://a.test/green.svg"]);
    expect((await dir.get(set))!.files.map((f) => f.name)).toEqual(["openai.svg"]);
  });

  it("свій файл: на місце знаку з його назвами; бренду без знаку — новий у наборі логотипів", async () => {
    const set = await logos({ "openai.svg": ["OpenAI", "G P T"] });
    const mine = { name: "Мій знак.svg", size: 10, bytes: SVG("#ffffff") };

    const file = await service.put({ brand: "OpenAI", aliases: ["G P T"], set, file: "openai.svg" }, mine);
    expect(file).toMatchObject({ set, name: "openai.svg" });
    const after = (await dir.get(set))!.files;
    expect(after.map((f) => [f.name, f.aliases, f.tone])).toEqual([["openai.svg", ["OpenAI", "G P T"], "light"]]);

    const added = await service.put({ brand: "Mojo", aliases: ["Mojo"], set: null, file: null }, mine);
    expect(added).toMatchObject({ set, name: "mojo.svg" });
    await expect(service.put({ brand: "X", aliases: [], set: null, file: null }, { ...mine, name: "x.txt" })).rejects.toThrow(
      /svg, png, jpg або webp/,
    );
  });

  it("закритий пошук прибирає свою теку; той, що йшов до перезапуску, — збій", async () => {
    const set = await logos({ "openai.svg": ["OpenAI"] });
    calls.call.mockReturnValue(new Promise(() => {}));
    const running = await service.start(await service.targetsOf([{ set, name: "openai.svg" }]), "", LIBRARY_HUNT);

    const restarted = new LogoHuntService(calls as unknown as ModelCallService, dir, sources as unknown as LogoSources, store);
    expect((await restarted.get(running.id))?.status).toBe("failed");

    await service.dismiss(running.id);
    expect(await readdir(store.root)).toEqual([]);
  });
});
