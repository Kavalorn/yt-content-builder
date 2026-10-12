import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail, ThumbTemplates } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Правка мініатюри на кроці: свій напис, дописка до промпту, свої картинки й
 * генерація з ручного режиму. Конвеєр у тестах не рушає — перевіряється лише
 * те, що лягло в задачу, крок і теку мініатюр.
 */

let api: Api;
let appDir = "";
let jobId = "";
let templateId = "";

const CHANNEL = "UC-thumbeditaaaaaaaaaaaaa";

const edit = (body: Record<string, unknown>) => api.send("POST", `/api/jobs/${jobId}/thumb`, body);
const detail = (res: { body: unknown }) => res.body as JobDetail;

/** Файл із комп'ютера — так, як його шле панель. Вміст серверу байдужий: він дивиться на ім'я й розмір. */
const sendImage = async (name: string) => {
  const form = new FormData();
  form.set("file", new Blob([Buffer.from("not really a png")]), name);
  const res = await fetch(`${api.base}/api/jobs/${jobId}/thumb/image`, { method: "POST", body: form });
  return { status: res.status, body: (await res.json()) as JobDetail };
};

beforeAll(async () => {
  // Тека каналу — у тимчасовій теці: картинки лягають у теку мініатюр задачі,
  // і писати їх у справжню відео-аппу тест не має права.
  appDir = path.join(process.env.YCB_CHANNELS_DIR!, "thumbedit");
  mkdirSync(path.join(appDir, "src"), { recursive: true });
  writeFileSync(path.join(appDir, "src", "index.ts"), "export {};");
  writeFileSync(path.join(appDir, "src", "Root.tsx"), "export {};");

  api = await startApi();
  api.sqlite
    .prepare(
      `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at, video_app)
       VALUES (?, 'Тестовий', NULL, '', ?, ?, ?)`,
    )
    .run(CHANNEL, Date.now(), Date.now(), appDir);
  const created = await api.send("POST", "/api/jobs", { targetSec: 60, title: "Відео", channel: CHANNEL });
  expect(created.status).toBe(201);
  jobId = detail(created).job.id;
  const templates = await api.send("POST", "/api/thumbs/templates", {
    name: "Базовий",
    prompt: 'YouTube thumbnail. Top text: "{{title}}"',
    model: "google/gemini-3.1-flash-image",
  });
  templateId = (templates.body as ThumbTemplates).templates[0]!.id;
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("свій напис і дописка до промпту", () => {
  it("лягають у задачу; рядок напису — один рядок без зайвих пробілів", async () => {
    const res = await edit({ top: "  GPT \n is   dead ", bottom: "", extra: " No robots. ", action: "save" });
    expect(res.status).toBe(200);
    const state = detail(res).job.state;
    expect(state.thumbTop).toBe("GPT is dead");
    expect(state.thumbBottom).toBeUndefined();
    expect(state.thumbExtra).toBe("No robots.");
  });

  it("`null` вимикає рядок — напис знову за шаблоном", async () => {
    const state = detail(await edit({ top: null })).job.state;
    expect(state.thumbTop).toBeUndefined();
    expect(state.thumbExtra).toBe("No robots.");
  });

  it("задовгий рядок — відмова, а не обрізаний напис", async () => {
    const res = await edit({ bottom: "x".repeat(101) });
    expect(res.status).toBe(400);
  });
});

describe("генерація з ручного режиму", () => {
  it("без режиму в запиті — відмова: мовчки на модель не перемикаємо", async () => {
    expect(detail(await edit({ mode: "manual" })).job.thumb_mode).toBe("manual");
    const res = await edit({ action: "generate" });
    expect(res.status).toBe(400);
  });

  it("немає шаблону — відмова, і крок лишається ручним", async () => {
    await api.send("DELETE", `/api/thumbs/templates/${templateId}`);
    const res = await edit({ mode: "model", action: "generate" });
    expect(res.status).toBe(400);
    expect(detail(await api.send("POST", `/api/jobs/${jobId}/thumb`, {})).job.thumb_mode).toBe("manual");
  });

  it("з режимом `model` — крок перемикається й стає в чергу з написом із того ж запиту", async () => {
    const templates = await api.send("POST", "/api/thumbs/templates", {
      name: "Знову",
      prompt: 'YouTube thumbnail. Top text: "{{title}}"',
      model: "google/gemini-3.1-flash-image",
    });
    const template = (templates.body as ThumbTemplates).templates[0]!.id;

    const res = await edit({ mode: "model", action: "generate", template, bottom: "AND NOBODY NOTICED", count: 2 });
    expect(res.status).toBe(200);
    const body = detail(res);
    expect(body.job.thumb_mode).toBe("model");
    expect(body.job.state.thumbBottom).toBe("AND NOBODY NOTICED");
    expect(body.steps.find((s) => s.key === "thumb")?.status).toBe("pending");
  });
});

describe("свої картинки для кадру", () => {
  let first = "";

  it("лягають у refs/ теки мініатюр задачі, з порожньою приміткою", async () => {
    const res = await sendImage("logo.png");
    expect(res.status).toBe(200);
    const images = res.body.job.state.thumbImages ?? [];
    expect(images).toHaveLength(1);
    first = images[0]!.path;
    expect(images[0]!.note).toBe("");
    expect(path.dirname(first)).toBe(path.join(appDir, "out", "thumbs", res.body.job.slug!, "refs"));
    expect(existsSync(first)).toBe(true);
  });

  it("не картинка — відмова", async () => {
    expect((await sendImage("notes.txt")).status).toBe(400);
  });

  it("примітка — правкою; чужий шлях туди не пролазить", async () => {
    const res = await edit({ images: [{ path: first, note: "  Put this logo in the corner.  " }] });
    expect(detail(res).job.state.thumbImages).toEqual([{ path: first, note: "Put this logo in the corner." }]);

    const foreign = await edit({ images: [{ path: "C:/Windows/win.ini", note: "" }] });
    expect(foreign.status).toBe(400);
  });

  it("не більше шести; прибрані зі списку місце звільняють", async () => {
    for (let i = 0; i < 5; i++) expect((await sendImage(`more-${i}.jpg`)).status).toBe(200);
    expect((await sendImage("seventh.webp")).status).toBe(409);

    const state = detail(await edit({ images: [] })).job.state;
    expect(state.thumbImages).toBeUndefined();
    expect((await sendImage("again.png")).status).toBe(200);
  });
});
