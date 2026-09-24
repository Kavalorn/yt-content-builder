import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { AbTest, JobDetail } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { startApi, type Api } from "./harness";

/**
 * A/B-тест назви й мініатюри.
 *
 * Сам тест іде в YouTube Studio, і API про нього мовчить. Тож перевіряється те,
 * за що відповідаємо ми: набір збирається з того, що людина відібрала; «запущено»
 * каже вона, а не ми; і через два тижні записується саме те, що стоїть на відео,
 * — а не здогад про переможця.
 *
 * Google і його сховище картинок підмінені. Картинки справжні — ffmpeg малює
 * три різні візерунки, а «YouTube» віддає один із них зменшеним до 320×180,
 * як віддає справжній.
 */

let api: Api;
let dir: string;

const CHANNEL = "UC-abtestaaaaaaaaaaaaaaaa";
const VIDEO = "vid-ab-1";
const DAY = 86_400_000;

/** Картинка з генератора ffmpeg — або зменшена копія наявної. */
function draw(file: string, args: string[]) {
  const res = spawnSync("ffmpeg", ["-y", "-v", "error", ...args, "-frames:v", "1", file]);
  if (res.status !== 0) throw new Error(`ffmpeg: ${String(res.stderr)}`);
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** Що «стоїть на відео»: назва й файл мініатюри, яку віддасть сховище картинок. */
function youtubeShows(look: { title: string; thumb: string } | null) {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.includes("googleapis.com/youtube/v3/videos")) {
      return Promise.resolve(
        json({
          items: look
            ? [
                {
                  id: VIDEO,
                  snippet: {
                    title: look.title,
                    thumbnails: { medium: { url: `https://i.ytimg.com/vi/${VIDEO}/mqdefault.jpg` } },
                  },
                },
              ]
            : [],
        }),
      );
    }
    if (url.startsWith("https://i.ytimg.com/") && look) {
      return Promise.resolve(new Response(readFileSync(look.thumb), { status: 200 }));
    }
    if (url.startsWith("https://")) throw new Error(`тест не чекав запиту до ${url}`);
    return real(input as never, init);
  });
}

const detail = async (id: string) => (await api.ask(`/api/jobs/${id}`)).body as JobDetail;
const publishArtifacts = async (id: string) =>
  (await detail(id)).steps.find((s) => s.key === "publish")!.artifacts;
const abTestOf = async (id: string) => (await publishArtifacts(id)).abTest as AbTest | null;

const setState = (id: string, state: Record<string, unknown>) =>
  api.sqlite.prepare("UPDATE jobs SET state_json = ? WHERE id = ?").run(JSON.stringify(state), id);

async function createJob(title: string): Promise<string> {
  const res = await api.send("POST", "/api/jobs", { targetSec: 60, title, channel: CHANNEL });
  expect(res.status).toBe(201);
  return (res.body as JobDetail).job.id;
}

const files = {
  a: "",
  b: "",
  c: "",
  /** C очима YouTube: зменшена й перестиснута. */
  liveC: "",
  /** Мініатюра, якої в наборі не було. */
  stranger: "",
};

beforeAll(async () => {
  dir = mkdtempSync(path.join(os.tmpdir(), "ycb-ab-"));
  files.a = path.join(dir, "thumb.jpg");
  files.b = path.join(dir, "cand-b.png");
  files.c = path.join(dir, "cand-c.png");
  files.liveC = path.join(dir, "live-c.jpg");
  files.stranger = path.join(dir, "stranger.jpg");

  draw(files.a, ["-f", "lavfi", "-i", "mandelbrot=size=1280x720"]);
  draw(files.b, ["-f", "lavfi", "-i", "testsrc=size=1280x720"]);
  draw(files.c, ["-f", "lavfi", "-i", "smptebars=size=1280x720"]);
  draw(files.liveC, ["-i", files.c, "-vf", "scale=320:180"]);
  draw(files.stranger, ["-f", "lavfi", "-i", "cellauto=size=320x180:rule=30"]);

  api = await startApi();
  api.sqlite
    .prepare(
      `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at)
       VALUES (?, ?, ?, '', ?, ?)`,
    )
    .run(
      CHANNEL,
      "Тестовий",
      JSON.stringify({
        refreshToken: "refresh",
        accessToken: "access",
        // Живий і через два тижні: тест перемотує годинник, а оновлювати токен
        // у тесті нема де.
        expiresAt: Date.now() + 365 * DAY,
        scope: "https://www.googleapis.com/auth/youtube",
      }),
      Date.now(),
      Date.now(),
    );
}, 60_000);

afterEach(() => {
  vi.restoreAllMocks();
  vi.setSystemTime(FROZEN);
});

afterAll(async () => {
  await api?.close();
});

// ── вибір кадрів ────────────────────────────────────────────────────────────

describe("кадри для тесту на кроці мініатюри", () => {
  let id: string;
  const series = ["C:/thumbs/cand-1.png", "C:/thumbs/cand-2.png", "C:/thumbs/cand-3.png", "C:/thumbs/cand-4.png"];

  beforeAll(async () => {
    id = await createJob("кадри для тесту");
    setState(id, { thumbCandidates: series, thumbPick: 0 });
  });

  it("беруться з серії й видні в артефактах кроку", async () => {
    const res = await api.send("POST", `/api/jobs/${id}/thumb`, { test: [series[2], series[1]] });
    expect(res.status).toBe(200);
    const thumb = (res.body as JobDetail).steps.find((s) => s.key === "thumb")!;
    expect(thumb.artifacts.test).toEqual([series[2], series[1]]);
    expect((res.body as JobDetail).job.state.thumbTest).toEqual([series[2], series[1]]);
  });

  it("обраний кадр і так A — у B його не взяти", async () => {
    const res = await api.send("POST", `/api/jobs/${id}/thumb`, { test: [series[0]] });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("як A");
  });

  it("чужий файл не приймається", async () => {
    const res = await api.send("POST", `/api/jobs/${id}/thumb`, { test: ["C:/Windows/win.ini"] });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("такого кадру в серії немає");
  });

  it("поруч з обраним — не більше двох", async () => {
    const res = await api.send("POST", `/api/jobs/${id}/thumb`, { test: series.slice(1) });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("не більше 2");
  });

  it("очищена серія забирає з собою й кадри тесту", async () => {
    await api.send("POST", `/api/jobs/${id}/thumb`, { action: "clear" });
    expect((await detail(id)).job.state.thumbTest).toEqual([]);
  });
});

// ── назви ───────────────────────────────────────────────────────────────────

describe("назви B і C у картці", () => {
  it("зберігаються разом із карткою й видні в ній", async () => {
    const id = await createJob("назви для тесту");
    const res = await api.send("POST", `/api/jobs/${id}/publish`, {
      action: "save",
      titleTest: ["Другий кут", ""],
    });
    expect(res.status).toBe(200);
    expect((await publishArtifacts(id)).card).toMatchObject({ titleTest: ["Другий кут"] });
  });

  it("кутові дужки — відмова з літерою поля", async () => {
    const id = await createJob("погана назва");
    const res = await api.send("POST", `/api/jobs/${id}/publish`, {
      action: "save",
      titleTest: ["", "<script>"],
    });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("назві C");
  });
});

// ── набір і підсумок ────────────────────────────────────────────────────────

describe("набір після публікації", () => {
  let id: string;

  beforeAll(async () => {
    id = await createJob("опубліковане");
    setState(id, { publishVideoId: VIDEO, publishUrl: `https://www.youtube.com/watch?v=${VIDEO}` });
    // Крок уже записав картку — так панель відрізняє викладене від невикладеного.
    api.sqlite
      .prepare("UPDATE job_steps SET artifacts_json = ? WHERE job_id = ? AND key = 'publish'")
      .run(JSON.stringify({ card: { title: "Назва A" }, videoId: VIDEO }), id);

    const { createAbTest } = await import("../src/contexts/publishing/public-api");
    await createAbTest({
      jobId: id,
      videoId: VIDEO,
      channelId: CHANNEL,
      thumbs: [files.a, files.b, files.c],
      titles: ["Назва A", "Назва B", "назва a "],
    });
  });

  it("мініатюри — копіями з відео в імені, назви — без повторів", async () => {
    const test = (await abTestOf(id))!;
    expect(test.thumbs).toHaveLength(3);
    expect(test.thumbs.map((f) => path.basename(f))).toEqual([
      `ab-${VIDEO}-a.jpg`,
      `ab-${VIDEO}-b.jpg`,
      `ab-${VIDEO}-c.jpg`,
    ]);
    for (const file of test.thumbs) expect(existsSync(file)).toBe(true);
    expect(test.titles).toEqual(["Назва A", "Назва B"]);
    expect(test.studioUrl).toContain(VIDEO);
    expect(test.launchedAt).toBeNull();
  });

  it("без позначки «запущено» підсумку не буде — навіть на вимогу", async () => {
    const res = await api.send("POST", `/api/jobs/${id}/ab`, { action: "settle" });
    expect(res.status).toBe(409);
    expect(JSON.stringify(res.body)).toContain("не запущено");
  });

  it("«запущено» ставить людина — і з нею видно, коли чекати підсумок", async () => {
    const res = await api.send("POST", `/api/jobs/${id}/ab`, { action: "launch" });
    expect(res.status).toBe(200);
    const test = (await abTestOf(id))!;
    expect(test.launchedAt).toBe(FROZEN.getTime());
    expect(test.dueAt).toBe(FROZEN.getTime() + 14 * DAY);
  });

  it("підсумок — те, що стоїть на відео: мініатюра C, назва B", async () => {
    youtubeShows({ title: "Назва B", thumb: files.liveC });
    const res = await api.send("POST", `/api/jobs/${id}/ab`, { action: "settle" });
    expect(res.status).toBe(200);

    const test = (await abTestOf(id))!;
    expect(test.decidedAt).not.toBeNull();
    expect(test.keptThumb).toBe(2);
    expect(test.keptTitle).toBe(1);
    expect(test.problem).toBeNull();
  });

  it("підсумок видно й в історії тестів", async () => {
    const res = await api.ask("/api/ab-tests");
    expect(res.status).toBe(200);
    const row = (res.body as AbTest[]).find((t) => t.videoId === VIDEO);
    expect(row).toMatchObject({ keptThumb: 2, keptTitle: 1, jobId: id });
  });

  it("записаний підсумок новим «запущено» не перебивається — спершу скинути", async () => {
    const again = await api.send("POST", `/api/jobs/${id}/ab`, { action: "launch" });
    expect(again.status).toBe(409);

    const reset = await api.send("POST", `/api/jobs/${id}/ab`, { action: "reset" });
    expect(reset.status).toBe(200);
    const test = (await abTestOf(id))!;
    expect(test).toMatchObject({ launchedAt: null, decidedAt: null, keptThumb: null, keptTitle: null });
  });

  it("чужа мініатюра й чужа назва записуються як «не з набору»", async () => {
    await api.send("POST", `/api/jobs/${id}/ab`, { action: "launch" });
    youtubeShows({ title: "Зовсім інша назва", thumb: files.stranger });
    await api.send("POST", `/api/jobs/${id}/ab`, { action: "settle" });

    const test = (await abTestOf(id))!;
    expect(test.decidedAt).not.toBeNull();
    expect(test.keptThumb).toBeNull();
    expect(test.keptTitle).toBeNull();
  });

  it("відео прибрали з каналу — причина лишається в наборі, підсумку немає", async () => {
    await api.send("POST", `/api/jobs/${id}/ab`, { action: "reset" });
    await api.send("POST", `/api/jobs/${id}/ab`, { action: "launch" });
    youtubeShows(null);

    const res = await api.send("POST", `/api/jobs/${id}/ab`, { action: "settle" });
    expect(res.status).toBe(400);
    const test = (await abTestOf(id))!;
    expect(test.decidedAt).toBeNull();
    expect(test.problem).toContain("прибрали");
  });

  it("фон підбиває підсумок сам, коли минуло два тижні, — і не раніше", async () => {
    await api.send("POST", `/api/jobs/${id}/ab`, { action: "reset" });
    await api.send("POST", `/api/jobs/${id}/ab`, { action: "launch" });
    youtubeShows({ title: "Назва A", thumb: files.liveC });

    const { settleDueAbTests } = await import("../src/contexts/publishing/application/ab-tests");

    vi.setSystemTime(FROZEN.getTime() + 13 * DAY);
    expect(await settleDueAbTests()).toBe(0);
    expect((await abTestOf(id))!.decidedAt).toBeNull();

    vi.setSystemTime(FROZEN.getTime() + 15 * DAY);
    expect(await settleDueAbTests()).toBe(1);
    expect((await abTestOf(id))!).toMatchObject({ keptThumb: 2, keptTitle: 0 });
  });

  it("задача без відео на каналі — тестувати нічого", async () => {
    const other = await createJob("ще не викладене");
    const res = await api.send("POST", `/api/jobs/${other}/ab`, { action: "launch" });
    expect(res.status).toBe(409);
  });
});

describe("набір, у якому нема чого тестувати", () => {
  it("одна мініатюра й одна назва — набору немає", async () => {
    const { createAbTest } = await import("../src/contexts/publishing/public-api");
    const made = await createAbTest({
      jobId: "job-x",
      videoId: "vid-single",
      channelId: CHANNEL,
      thumbs: [files.a],
      titles: ["Одна", "одна"],
    });
    expect(made).toBeNull();
  });
});
