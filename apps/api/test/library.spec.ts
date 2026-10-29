import type { AssetProbeHit, AssetSet } from "@ycb/contracts";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AssetLibraryService } from "../src/contexts/library/public-api";
import { startApi, type Api } from "./harness";

let api: Api;

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api.close();
});

const SVG_BLACK = '<svg role="img" viewBox="0 0 24 24"><title>OpenAI</title><path d="M0 0h24v24H0z"/></svg>';
const SVG_WHITE = '<svg fill="#ffffff" viewBox="0 0 24 24"><title>Anthropic</title><path d="M0 0h24v24H0z"/></svg>';

async function upload(id: string, name: string, body: string): Promise<{ status: number; body: unknown }> {
  const form = new FormData();
  form.set("file", new Blob([body], { type: "image/svg+xml" }), name);
  const res = await fetch(`${api.base}/api/library/${id}/files`, { method: "POST", body: form });
  return { status: res.status, body: await res.json() };
}

const find = (sets: unknown, id: string) => (sets as AssetSet[]).find((s) => s.id === id)!;

describe("бібліотека наборів", () => {
  let id = "";

  it("набір заводиться текою з set.json", async () => {
    const res = await api.send("POST", "/api/library", { name: "Logos", scenes: { on: true, prompt: "small, near the name" } });
    expect(res.status).toBe(200);
    const set = (res.body as AssetSet[])[0]!;
    id = set.id;
    expect(set).toMatchObject({ id: "logos", name: "Logos", trigger: "mention", scenes: { on: true }, files: [] });
    const manifest = JSON.parse(readFileSync(path.join(process.env.YCB_LIBRARY_DIR!, "logos", "set.json"), "utf8"));
    expect(manifest).toMatchObject({ name: "Logos", scenes: { on: true, prompt: "small, near the name" } });
  });

  it("без назви — 400 з поясненням", async () => {
    const res = await api.send("POST", "/api/library", { name: "" });
    expect(res.status).toBe(400);
  });

  it("файли: назви з <title>, тон знаку; чужий формат — відмова", async () => {
    await upload(id, "openai.svg", SVG_BLACK);
    const res = await upload(id, "anthropic.svg", SVG_WHITE);
    const set = find(res.body, id);
    expect(set.files.map((f) => [f.name, f.aliases, f.auto, f.tone])).toEqual([
      // Ім'я файлу збігається з <title> без огляду на регістр — одна назва, не дві.
      ["anthropic.svg", ["Anthropic"], true, "light"],
      ["openai.svg", ["OpenAI"], true, "dark"],
    ]);

    const form = new FormData();
    form.set("file", new Blob(["x"]), "notes.txt");
    const bad = await fetch(`${api.base}/api/library/${id}/files`, { method: "POST", body: form });
    expect(bad.status).toBe(400);
  });

  it("назви файлу: свої замість авто, порожні — назад до авто", async () => {
    let res = await api.send("PUT", `/api/library/${id}/files/openai.svg`, { aliases: ["OpenAI", "GPT", "ChatGPT"] });
    expect(find(res.body, id).files.find((f) => f.name === "openai.svg")).toMatchObject({
      aliases: ["OpenAI", "GPT", "ChatGPT"],
      auto: false,
    });
    res = await api.send("PUT", `/api/library/${id}/files/anthropic.svg`, { aliases: [] });
    expect(find(res.body, id).files.find((f) => f.name === "anthropic.svg")).toMatchObject({ auto: true });
  });

  it("теги файлу: малими літерами, у set.json — і в пошук назв не йдуть", async () => {
    const res = await api.send("PUT", `/api/library/${id}/files/openai.svg/tags`, { tags: ["Шок", "сарказм", "шок"] });
    expect(res.status).toBe(200);
    const files = find(res.body, id).files;
    expect(files.find((f) => f.name === "openai.svg")!.tags).toEqual(["шок", "сарказм"]);
    expect(files.find((f) => f.name === "anthropic.svg")!.tags).toEqual([]);

    const manifest = JSON.parse(readFileSync(path.join(process.env.YCB_LIBRARY_DIR!, id, "set.json"), "utf8"));
    expect(manifest.tags).toEqual({ "openai.svg": ["шок", "сарказм"] });

    // «Шок» у сценарії — не згадка файлу: емоції не підкладають картинок.
    expect((await api.send("POST", "/api/library/probe", { text: "Шок і сарказм" })).body).toEqual([]);
    expect((await api.send("PUT", `/api/library/${id}/files/nope.svg/tags`, { tags: ["x"] })).status).toBe(400);
  });

  it("категорії файлу — окремо від тегів, за тим самим правилом", async () => {
    const res = await api.send("PUT", `/api/library/${id}/files/openai.svg/categories`, { categories: ["Brainrot", "класика"] });
    expect(res.status).toBe(200);
    expect(find(res.body, id).files.find((f) => f.name === "openai.svg")).toMatchObject({
      categories: ["brainrot", "класика"],
      tags: ["шок", "сарказм"],
    });
    const manifest = JSON.parse(readFileSync(path.join(process.env.YCB_LIBRARY_DIR!, id, "set.json"), "utf8"));
    expect(manifest.categories).toEqual({ "openai.svg": ["brainrot", "класика"] });
    expect((await api.send("POST", "/api/library/probe", { text: "brainrot" })).body).toEqual([]);
  });

  it("свій файл на місце наявного: ім'я, назви й теги ті самі, інше розширення — лише розширення", async () => {
    const png = Buffer.from("89504e470d0a1a0a0000000d49484452000000c8000000c80806000000", "hex");
    const form = new FormData();
    form.set("file", new Blob([png], { type: "image/png" }), "my-openai.png");
    let res = await fetch(`${api.base}/api/library/${id}/files/openai.svg/replace`, { method: "POST", body: form });
    expect(res.status).toBe(200);
    let file = find(await res.json(), id).files.find((f) => f.name.startsWith("openai"));
    expect(file).toMatchObject({
      name: "openai.png",
      aliases: ["OpenAI", "GPT", "ChatGPT"],
      auto: false,
      tags: ["шок", "сарказм"],
      categories: ["brainrot", "класика"],
    });

    // Не той формат — відмова, а старий файл лишається на місці.
    const txt = new FormData();
    txt.set("file", new Blob(["hi"], { type: "text/plain" }), "notes.txt");
    res = await fetch(`${api.base}/api/library/${id}/files/openai.png/replace`, { method: "POST", body: txt });
    expect(res.status).toBe(400);

    form.set("file", new Blob([SVG_BLACK], { type: "image/svg+xml" }), "back.svg");
    res = await fetch(`${api.base}/api/library/${id}/files/openai.png/replace`, { method: "POST", body: form });
    file = find(await res.json(), id).files.find((f) => f.name.startsWith("openai"));
    expect(file).toMatchObject({ name: "openai.svg", aliases: ["OpenAI", "GPT", "ChatGPT"], tags: ["шок", "сарказм"] });
  });

  it("проба тексту — що знайшлося б", async () => {
    const res = await api.send("POST", "/api/library/probe", { text: "G P T five vs Anthropic, and GPT again" });
    expect(res.body as AssetProbeHit[]).toEqual([
      { set: "Logos", file: "openai.svg", label: "OpenAI", count: 2 },
      { set: "Logos", file: "anthropic.svg", label: "Anthropic", count: 1 },
    ]);
  });

  it("крок бере лише згадане й лише з наборів, підкладених цьому кроку", async () => {
    const library = api.get(AssetLibraryService);
    const sources = {
      title: "GPT-6 is here",
      description: "",
      sentences: [
        { start: 1.5, text: "Open A I just shipped it." },
        { start: 9.25, text: "Nobody else did." },
        { start: 12, text: "And G P T six is fast." },
      ],
      script: "",
    };

    const scenes = await library.pick("scenes", sources);
    expect(scenes).toHaveLength(1);
    expect(scenes[0]).toMatchObject({ id, prompt: "small, near the name" });
    expect(scenes[0]!.files.map((f) => [f.label, f.times, f.inTitle])).toEqual([["OpenAI", [1.5, 12], true]]);

    // Мініатюрі набір не підкладено — їй нічого.
    expect(await library.pick("thumb", sources)).toEqual([]);
  });

  it("«завжди» — усі файли набору, без пошуку", async () => {
    const set = find((await api.ask("/api/library")).body, id);
    await api.send("PUT", `/api/library/${id}`, { ...set, trigger: "always", thumb: { on: true, prompt: "" } });
    const picked = await api.get(AssetLibraryService).pick("thumb", { title: "", description: "", sentences: [], script: "" });
    expect(picked[0]!.files.map((f) => f.label).sort()).toEqual(["Anthropic", "OpenAI"]);
  });

  it("файл і набір прибираються; чужий шлях — ні", async () => {
    let res = await api.send("DELETE", `/api/library/${id}/files/${encodeURIComponent("..\\set.json")}`);
    expect(res.status).toBe(400);
    res = await api.send("DELETE", `/api/library/${id}/files/openai.svg`);
    expect(find(res.body, id).files.map((f) => f.name)).toEqual(["anthropic.svg"]);
    // Разом із файлом — і його мітки; без жодної поля в set.json немає.
    const manifest = JSON.parse(readFileSync(path.join(process.env.YCB_LIBRARY_DIR!, id, "set.json"), "utf8"));
    expect(manifest).not.toHaveProperty("tags");
    expect(manifest).not.toHaveProperty("categories");
    res = await api.send("DELETE", `/api/library/${id}`);
    expect(res.body).toEqual([]);
    expect(existsSync(path.join(process.env.YCB_LIBRARY_DIR!, id))).toBe(false);
  });
});
