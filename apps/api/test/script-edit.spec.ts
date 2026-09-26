import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { JobDetail } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { PythonServiceClient } from "../src/contexts/media/public-api";
import { startApi, type Api } from "./harness";

/**
 * Правка сценарію руками — у картці кроку, поки він чекає «далі».
 *
 * Сервіс озвучки підмінений: чанкер тут не запускається, а відповідає
 * заготовленим заміром. Модель не потрібна зовсім — правка її не кличе.
 */

const media = vi.hoisted(() => ({ callService: vi.fn() }));
const fakeServices = { provide: PythonServiceClient, useValue: { call: media.callService } };

let api: Api;
const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-script-edit-"));
const SCRIPT = path.join(dir, "script-en.md");
const at = FROZEN.getTime();

const ARTIFACTS = {
  scriptPath: SCRIPT,
  refs: [{ url: "https://mimo.xiaomi.com/mimo-v2-6", note: "" }],
  refsRead: ["https://mimo.xiaomi.com/mimo-v2-6"],
  chars: 20,
  blocks: 1,
  chunks: 1,
  estimatedSec: 1,
  targetSec: 360,
};

const edit = (job: string, text: unknown) => api.send("PUT", `/api/jobs/${job}/script`, { text });
/** Артефакти кроку — ті, що читає картка (`artifacts`), і ті, що лежать у базі, мусять збігатись. */
function artifactsOf(detail: JobDetail): Record<string, unknown> {
  const step = detail.steps.find((s) => s.key === "script")!;
  const shown = (step as unknown as { artifacts: Record<string, unknown> }).artifacts;
  expect(shown).toEqual(JSON.parse(step.artifacts_json));
  return shown;
}

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const job = sqlite.prepare(
      `INSERT INTO jobs (id, title, target_sec, voice, state_json, created_at, updated_at) VALUES (?, ?, 360, 'daniil', ?, ?, ?)`,
    );
    const state = JSON.stringify({ videoNo: 7, scriptPath: SCRIPT });
    job.run("waiting", "На паузі", state, at, at);
    job.run("done", "Уже далі", state, at, at);

    const step = sqlite.prepare(
      `INSERT INTO job_steps (job_id, key, idx, mode, status, artifacts_json) VALUES (?, 'script', 0, 'confirm', ?, ?)`,
    );
    step.run("waiting", "waiting", JSON.stringify(ARTIFACTS));
    step.run("done", "done", JSON.stringify(ARTIFACTS));
  }, [fakeServices]);
}, 60_000);

beforeEach(() => {
  writeFileSync(SCRIPT, "Стара чернетка моделі.\n");
  media.callService.mockReset();
  media.callService.mockResolvedValue({
    chunks: [
      { id: 1, chars: 1300 },
      { id: 2, chars: 1400 },
    ],
    estimate: { chars: 2700, total: 154.3 },
  });
});

afterAll(async () => {
  await api?.close();
});

describe("правка сценарію в картці", () => {
  it("текст — у файл, замір — чанкером, звіт моделі лишається", async () => {
    const text = `${"Перший акт, виправлений руками. ".repeat(40)}\r\n<--->\r\n${"Другий акт. ".repeat(110)}  `;
    const res = await edit("waiting", text);
    expect(res.status).toBe(200);

    // Той самий файл, рядки — як у Unix, без хвостових пробілів.
    const saved = readFileSync(SCRIPT, "utf8");
    expect(saved).toBe(`${text.replace(/\r\n/g, "\n").trim()}\n`);

    // Чанкер спитали про той самий файл і без відеокарти.
    expect(media.callService).toHaveBeenCalledWith(
      "tts",
      "plan",
      { project: "yt-video-7", script: SCRIPT },
      expect.objectContaining({ gpu: false }),
    );

    const a = artifactsOf(res.body as JobDetail);
    expect(a).toMatchObject({ chars: 2700, chunks: 2, blocks: 2, estimatedSec: 154 });
    expect(a.blockChars).toEqual([expect.any(Number), expect.any(Number)]);
    // Джерела й прочитане — з прогону моделі, правка їх не чіпає.
    expect(a.refsRead).toEqual(ARTIFACTS.refsRead);
    expect(a.refs).toEqual(ARTIFACTS.refs);
  });

  it("чанкер не відповів — текст однаково збережено, довжина оцінена за темпом", async () => {
    media.callService.mockRejectedValue(new Error("tts недоступний"));
    const text = "Короткий виправлений текст сценарію, лише один блок. ".repeat(10).trim();
    const res = await edit("waiting", text);
    expect(res.status).toBe(200);
    expect(readFileSync(SCRIPT, "utf8")).toBe(`${text}\n`);
    const a = artifactsOf(res.body as JobDetail);
    expect(a).toMatchObject({ chars: text.length, blocks: 1, chunks: 1 });
    expect(a.estimatedSec).toBe(Math.round(text.length / 17.5));
  });

  it("крок уже не на паузі — 409, файл не чіпається", async () => {
    const res = await edit("done", "Новий текст");
    expect(res.status).toBe(409);
    expect((res.body as { error: string }).error).toMatch(/чекає на «далі»/);
    expect(readFileSync(SCRIPT, "utf8")).toBe("Стара чернетка моделі.\n");
  });

  it("порожній текст чи не рядок — 400; немає задачі — 404", async () => {
    expect((await edit("waiting", "   \n  ")).status).toBe(400);
    expect((await edit("waiting", 42)).status).toBe(400);
    expect((await edit("no-such-job", "текст")).status).toBe(404);
    expect(readFileSync(SCRIPT, "utf8")).toBe("Стара чернетка моделі.\n");
    expect(media.callService).not.toHaveBeenCalled();
  });
});
