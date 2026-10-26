import { readdir, rm } from "node:fs/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelCallService } from "../../assistant/public-api";
import { AssetSetDirectory } from "../infrastructure/asset-sets/asset-set.directory";
import type { LogoAttempt, LogoSources } from "../infrastructure/logos/logo-sources";
import { BrandLogoService } from "./brand-logo.service";

/**
 * Знаки брендів на кроці «Розкладка ассетів».
 *
 * Бібліотека справжня — у тимчасовій теці (`YCB_LIBRARY_DIR` із `setup.ts`), а
 * модель і джерела знаків підмінені: ні `claude`, ні мережі тут немає. Головне:
 * що вже є в бібліотеці, того не шукають і не завантажують удруге.
 */

const SVG = (title: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg"><title>${title}</title><path fill="#76B900" d="M0 0h1v1z"/></svg>`);
const none: LogoAttempt = { why: "немає" };

const reply = (brands: unknown[]) => ({
  result: `Бренди:\n${JSON.stringify({ brands })}`,
  costUsd: 0,
  durationMs: 10,
  sessionId: null,
  numTurns: 1,
  usage: { input: 1, output: 1, cacheWrite: 0, cacheRead: 0 },
  model: "claude-sonnet-5",
});

const brand = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  aliases: [],
  existing: null,
  simpleIcons: [],
  wikipedia: null,
  domain: null,
  ...extra,
});

const calls = { call: vi.fn() };
const sources = { simpleIcons: vi.fn(), wikidata: vi.fn(), site: vi.fn() };
const dir = new AssetSetDirectory();
const service = new BrandLogoService(calls as unknown as ModelCallService, dir, sources as unknown as LogoSources);
const ctx = { jobId: null, key: "assets" as const, signal: new AbortController().signal, cost: () => {} };
const video = (script: string) => ({ title: "Відео", script, cwd: process.cwd() });

beforeEach(async () => {
  await rm(dir.root, { recursive: true, force: true });
  calls.call.mockReset();
  for (const fn of Object.values(sources)) fn.mockReset().mockResolvedValue(none);
});

async function library(files: Record<string, string[]>): Promise<void> {
  const id = await dir.create({ name: "Логотипи", trigger: "mention", scenes: { on: true, prompt: "" } });
  for (const [name, aliases] of Object.entries(files)) {
    const saved = await dir.saveFile(id, { name, size: 0, bytes: SVG(aliases[0] ?? name) });
    if (aliases.length) await dir.setAliases(id, saved, aliases);
  }
}

describe("знаки брендів", () => {
  it("нового бренду — із Simple Icons у набір логотипів, з назвами з тексту", async () => {
    await library({ "openai.svg": ["OpenAI"] });
    calls.call.mockResolvedValue(reply([brand("NVIDIA", { aliases: ["N VIDIA"], simpleIcons: ["nvidia"] })]));
    sources.simpleIcons.mockResolvedValue({
      found: { upload: { name: "nvidia.svg", size: 10, bytes: SVG("NVIDIA") }, source: "simple-icons", url: "https://cdn.simpleicons.org/nvidia" },
    });

    const [logo] = await service.forVideo(ctx, video("Trained on one NVIDIA H one hundred."));
    expect(logo).toMatchObject({ name: "NVIDIA", status: "added", source: "simple-icons", aliases: ["NVIDIA"] });
    expect(logo!.file).toMatchObject({ set: "lohotypy", name: "nvidia.svg" });
    expect(sources.simpleIcons).toHaveBeenCalledWith(["nvidia"]);

    const set = (await dir.list()).find((s) => s.id === "lohotypy")!;
    expect(set.files.find((f) => f.name === "nvidia.svg")?.aliases).toEqual(["NVIDIA"]);
  });

  it("уже є в бібліотеці й текст його називає — нічого не шукає", async () => {
    await library({ "openai.svg": ["OpenAI"] });
    calls.call.mockResolvedValue(reply([brand("OpenAI", { existing: "openai.svg" })]));

    const [logo] = await service.forVideo(ctx, video("OpenAI released a model."));
    expect(logo).toMatchObject({ status: "exists", aliases: ["OpenAI"], file: { name: "openai.svg" } });
    for (const fn of Object.values(sources)) expect(fn).not.toHaveBeenCalled();
  });

  it("уже є, але текст називає бренд інакше — дописує назву, не завантажує", async () => {
    await library({ "openai.svg": ["OpenAI"] });
    calls.call.mockResolvedValue(reply([brand("OpenAI", { aliases: ["G P T"] })]));

    const [logo] = await service.forVideo(ctx, video("G P T six Astra called it harmless."));
    expect(logo).toMatchObject({ status: "linked", aliases: ["G P T"], file: { name: "openai.svg" } });
    for (const fn of Object.values(sources)) expect(fn).not.toHaveBeenCalled();
    const file = (await dir.list())[0]!.files.find((f) => f.name === "openai.svg")!;
    expect(file.aliases).toEqual(["OpenAI", "G P T"]);
  });

  it("файл зі slug бренду в імені — теж уже є", async () => {
    await library({ "nextdotjs.svg": [] });
    calls.call.mockResolvedValue(reply([brand("Next.js")]));
    const [logo] = await service.forVideo(ctx, video("Built with Next.js today."));
    expect(logo?.status).not.toBe("added");
    expect(sources.simpleIcons).not.toHaveBeenCalled();
  });

  it("ніде немає — причина по кожному джерелу; файлів не додано", async () => {
    await library({});
    calls.call.mockResolvedValue(reply([brand("Guy's Hospital", { wikipedia: "Guy's Hospital", domain: "guysandstthomas.nhs.uk" })]));
    sources.wikidata.mockResolvedValue({ why: "без знаку" });
    sources.site.mockResolvedValue({ why: "guysandstthomas.nhs.uk: придатної іконки немає" });

    const [logo] = await service.forVideo(ctx, video("A surgeon at Guy's Hospital in London."));
    expect(logo).toMatchObject({ status: "failed", aliases: ["Guy's Hospital"] });
    expect(logo!.why).toBe("Simple Icons: немає · Wikidata: без знаку · сайт: guysandstthomas.nhs.uk: придатної іконки немає");
    expect(sources.wikidata).toHaveBeenCalledWith("Guy's Hospital", "Guy's Hospital", ctx.signal);
    expect((await readdir(`${dir.root}/lohotypy`)).filter((n) => !n.endsWith(".json"))).toEqual([]);
  });

  it("назви, якої немає в тексті, не шукає — сцени однаково б її не знайшли", async () => {
    calls.call.mockResolvedValue(reply([brand("Microsoft", { aliases: ["MSFT"] })]));
    const [logo] = await service.forVideo(ctx, video("Nothing about that company here."));
    expect(logo).toMatchObject({ status: "failed", why: "жодної з назв у тексті не знайшлось" });
    expect(sources.simpleIcons).not.toHaveBeenCalled();
  });

  it("набору логотипів немає — заводить його, за згадкою й для сцен", async () => {
    calls.call.mockResolvedValue(reply([brand("Wikidata Brand", { wikipedia: "Wikidata Brand" })]));
    sources.wikidata.mockResolvedValue({
      found: { upload: { name: "Wikidata Brand logo.png", size: 10, bytes: Buffer.from("png") }, source: "wikidata", url: "https://x" },
    });
    const [logo] = await service.forVideo(ctx, video("The Wikidata Brand made it."));
    expect(logo).toMatchObject({ status: "added", source: "wikidata", file: { name: "wikidatabrand.png" } });
    const [set] = await dir.list();
    expect(set).toMatchObject({ name: "Логотипи", trigger: "mention", scenes: { on: true } });
  });
});
