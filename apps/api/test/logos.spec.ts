import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AssetSet, JobDetail } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * Свій файл на місце знаку зі звіту кроку «Розкладка ассетів».
 *
 * Звіт — як у справжній задачі про Rust: модель поставила C# знак C++. Заміна
 * для C# не має переписати знак C++ — C# дістає окремий файл.
 */

let api: Api;
const LIB = process.env.YCB_LIBRARY_DIR!;
const SVG = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" fill="${fill}"><path d="M0 0h24v24H0z"/></svg>`;
const CPP = path.join(LIB, "logos", "cplusplus.svg");

const logo = (name: string, aliases: string[], file?: string) => ({
  name,
  status: file ? "exists" : "failed",
  aliases,
  ...(file ? { file: { set: "logos", name: file, path: path.join(LIB, "logos", file) } } : { why: "немає" }),
});

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const at = FROZEN.getTime();
    sqlite
      .prepare(`INSERT INTO jobs (id, title, target_sec, voice, state_json, created_at, updated_at) VALUES (?, ?, 360, 'daniil', '{}', ?, ?)`)
      .run("rust", "rust", at, at);
    const logos = [logo("C++", ["C plus plus"], "cplusplus.svg"), logo("C#", ["C plus plus"], "cplusplus.svg"), logo("Mojo", ["Mojo"])];
    sqlite
      .prepare(`INSERT INTO job_steps (job_id, key, idx, mode, status, artifacts_json) VALUES (?, ?, ?, ?, ?, ?)`)
      .run("rust", "assets", 3, "confirm", "waiting", JSON.stringify({ voiceStatic: "audio/x.wav", logos }));
  });
  await api.send("POST", "/api/library", { name: "Logos" });
  const form = new FormData();
  form.set("file", new Blob([SVG("#00599c")], { type: "image/svg+xml" }), "cplusplus.svg");
  await fetch(`${api.base}/api/library/logos/files`, { method: "POST", body: form });
  await api.send("PUT", "/api/library/logos/files/cplusplus.svg", { aliases: ["C++", "C plus plus"] });
}, 60_000);

afterAll(async () => {
  await api?.close();
});

async function replace(brand: string, fill: string): Promise<{ status: number; body: JobDetail }> {
  const form = new FormData();
  form.set("brand", brand);
  form.set("file", new Blob([SVG(fill)], { type: "image/svg+xml" }), "mine.svg");
  const res = await fetch(`${api.base}/api/jobs/rust/logos/replace`, { method: "POST", body: form });
  return { status: res.status, body: (await res.json()) as JobDetail };
}

const reported = (detail: JobDetail, name: string) =>
  (JSON.parse(detail.steps.find((s) => s.key === "assets")!.artifacts_json) as { logos: ReturnType<typeof logo>[] }).logos.find(
    (l) => l.name === name,
  ) as Record<string, unknown> & { file?: { name: string } };

const files = async () => ((await api.send("GET", "/api/library")).body as AssetSet[])[0]!.files;

describe("свій знак зі звіту кроку", () => {
  it("C# на чужому знаку C++ — окремий файл, знак C++ цілий", async () => {
    const res = await replace("C#", "#9b4f96");
    expect(res.status).toBe(200);
    expect(reported(res.body, "C#")).toMatchObject({ status: "added", source: "manual", file: { name: "csharp.svg" } });
    expect(reported(res.body, "C#").replacedAt).toEqual(expect.any(Number));
    expect(reported(res.body, "C++").file?.name).toBe("cplusplus.svg");
    expect(readFileSync(CPP, "utf8")).toContain("#00599c");
    // «C plus plus» лишається знаку C++: інакше згадка підкладала б обидва.
    expect((await files()).map((f) => [f.name, f.aliases])).toEqual([
      ["cplusplus.svg", ["C++", "C plus plus"]],
      ["csharp.svg", ["C#"]],
    ]);
  });

  it("свій знак бренду — на місце файлу з тими самими назвами", async () => {
    const res = await replace("C++", "#ffffff");
    expect(reported(res.body, "C++")).toMatchObject({ source: "manual", file: { name: "cplusplus.svg" } });
    expect(readFileSync(CPP, "utf8")).toContain("#ffffff");
    expect((await files()).find((f) => f.name === "cplusplus.svg")?.aliases).toEqual(["C++", "C plus plus"]);
  });

  it("бренд, чийого знаку не знайшлось, — новий файл; чужий бренд і чужий формат — відмова", async () => {
    expect(reported((await replace("Mojo", "#ff4400")).body, "Mojo")).toMatchObject({ status: "added", file: { name: "mojo.svg" } });
    expect((await replace("Python", "#000")).status).toBe(404);

    const form = new FormData();
    form.set("brand", "Mojo");
    form.set("file", new Blob(["hi"], { type: "text/plain" }), "notes.txt");
    expect((await fetch(`${api.base}/api/jobs/rust/logos/replace`, { method: "POST", body: form })).status).toBe(400);
  });
});
