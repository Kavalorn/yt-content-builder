import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail, ThumbTemplates } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Шаблон мініатюри за замовчуванням — свій у кожного каналу.
 *
 * Самі шаблони спільні, а типовий у різних каналів різний: у кожного свій
 * вигляд мініатюр. Новий канал без свого типового не малює шаблоном сусіда —
 * його задача йде без шаблону, і крок спитає.
 */

let api: Api;

const DEV = "UC-thumb-dev";
const STOIC = "UC-thumb-stoic";

const template = (name: string) => ({
  name,
  prompt: 'YouTube thumbnail. Top text: "{{title}}"',
  model: "google/gemini-3.1-flash-image",
});

const configure = async (body: Record<string, unknown>) => api.send("PATCH", "/api/thumbs/templates", body);

const jobTemplate = async (channel: string): Promise<string | null> => {
  const res = await api.send("POST", "/api/jobs", { targetSec: 60, title: "Відео", channel });
  expect(res.status).toBe(201);
  return (res.body as JobDetail).job.state.thumbTemplate ?? null;
};

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const insert = sqlite.prepare(
      `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at) VALUES (?, ?, NULL, '', ?, ?)`,
    );
    insert.run(DEV, "DevLogic", 1, 1);
    insert.run(STOIC, "Stoic", 2, 2);
    sqlite.prepare("INSERT INTO settings (key, value) VALUES ('youtube_active_channel', ?)").run(DEV);
  });
}, 60_000);

afterAll(async () => {
  await api?.close();
});

describe("шаблон мініатюри за замовчуванням — свій у каналу", () => {
  let first = "";
  let second = "";

  it("перший шаблон стає типовим лише обраного каналу", async () => {
    const res = await api.send("POST", "/api/thumbs/templates", template("Dev"));
    const state = res.body as ThumbTemplates;
    first = state.templates[0]!.id;
    expect(state.defaults).toEqual({ [DEV]: first });

    second = (
      (await api.send("POST", "/api/thumbs/templates", template("Stoic"))).body as ThumbTemplates
    ).templates[1]!.id;
  });

  it("канал без свого типового — задача без шаблону, а не шаблон сусіда", async () => {
    expect(await jobTemplate(DEV)).toBe(first);
    expect(await jobTemplate(STOIC)).toBe(null);
  });

  it("типовий задається каналу окремо — сусіда це не зачіпає", async () => {
    const res = await configure({ channel: STOIC, defaultId: second });
    expect(res.status).toBe(200);
    expect((res.body as ThumbTemplates).defaults).toEqual({ [DEV]: first, [STOIC]: second });

    expect(await jobTemplate(STOIC)).toBe(second);
    expect(await jobTemplate(DEV)).toBe(first);
  });

  it("зняти типовий — лише в цього каналу", async () => {
    const res = await configure({ channel: STOIC, defaultId: null });
    expect((res.body as ThumbTemplates).defaults).toEqual({ [DEV]: first });
  });

  it("без каналу — для обраного", async () => {
    await configure({ defaultId: second });
    expect(((await api.ask("/api/thumbs/templates")).body as ThumbTemplates).defaults).toEqual({ [DEV]: second });
  });

  it("видалений шаблон перестає бути типовим", async () => {
    await api.send("DELETE", `/api/thumbs/templates/${second}`);
    expect(((await api.ask("/api/thumbs/templates")).body as ThumbTemplates).defaults).toEqual({});
  });

  it("чужий канал — відмова", async () => {
    const res = await configure({ channel: "UC-nobody", defaultId: first });
    expect(res.status).toBe(400);
  });
});
