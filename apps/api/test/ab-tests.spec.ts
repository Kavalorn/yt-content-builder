import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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
let appDir: string;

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

  // Аппа каналу — у тимчасовій теці: завантажені варіанти лягають у теку
  // мініатюр задачі, і писати їх у справжню відео-аппу тест не має права.
  appDir = path.join(process.env.YCB_APPS_DIR!, "video-abtest");
  mkdirSync(path.join(appDir, "src"), { recursive: true });
  writeFileSync(path.join(appDir, "package.json"), "{}");
  writeFileSync(path.join(appDir, "src", "Root.tsx"), "export {};");

  api = await startApi();
  api.sqlite
    .prepare(
      `INSERT INTO youtube_channels (id, title, tokens_json, contact_email, connected_at, added_at, video_app)
       VALUES (?, ?, ?, '', ?, ?, ?)`,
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
      appDir,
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
    expect(JSON.stringify(res.body)).toContain("такого кадру немає");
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

// ── свої картинки ───────────────────────────────────────────────────────────

describe("свої картинки як варіанти — те, чим живе ручний режим", () => {
  let id: string;

  /** Файл із компʼютера — так, як його шле панель. */
  const send = async (file: string, name: string) => {
    const form = new FormData();
    form.set("file", new Blob([readFileSync(file)]), name);
    const res = await fetch(`${api.base}/api/jobs/${id}/thumb/variant`, { method: "POST", body: form });
    return { status: res.status, body: (await res.json()) as JobDetail & { error?: string } };
  };

  beforeAll(async () => {
    id = await createJob("своя мініатюра з варіантами");
  });

  it("картинка стає варіантом B — у теці мініатюр задачі, 1280×720", async () => {
    const res = await send(files.b, "b.png");
    expect(res.status).toBe(200);

    const test = res.body.job.state.thumbTest ?? [];
    expect(test).toHaveLength(1);
    expect(test[0]!.startsWith(path.join(appDir, "out", "thumbs"))).toBe(true);
    expect(existsSync(test[0]!)).toBe(true);

    const probe = spawnSync("ffprobe", [
      "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", test[0]!,
    ]);
    expect(String(probe.stdout).trim()).toBe("1280,720");

    const thumb = res.body.steps.find((s) => s.key === "thumb")!;
    expect(thumb.artifacts.test).toEqual(test);
  });

  it("друга — C; третьої поруч із головною тест не бере", async () => {
    expect((await send(files.c, "c.jpg")).status).toBe(200);
    const third = await send(files.a, "a.jpg");
    expect(third.status).toBe(409);
    expect(third.body.error).toContain("приберіть");
  });

  it("не картинка — відмова", async () => {
    await api.send("POST", `/api/jobs/${id}/thumb`, { test: [] });
    const res = await send(files.a, "notes.txt");
    expect(res.status).toBe(400);
  });

  it("прибирається тим самим списком, що й кадр серії, — разом зі своєю назвою", async () => {
    await send(files.b, "b.png");
    const added = await send(files.c, "c.png");
    const [b, c] = added.body.job.state.thumbTest!;
    await api.send("POST", `/api/jobs/${id}/publish`, { action: "save", titleTest: ["Назва B", "Назва C"] });

    const removed = await api.send("POST", `/api/jobs/${id}/thumb`, { test: [c] });
    expect(removed.status).toBe(200);
    expect((removed.body as JobDetail).job.state.thumbTest).toEqual([c]);
    expect((removed.body as JobDetail).job.state.publishTitleTest).toEqual(["Назва C"]);
    expect(b).toBeTruthy();

    await api.send("POST", `/api/jobs/${id}/thumb`, { action: "clear" });
    expect((await detail(id)).job.state.thumbTest).toEqual([c]);
  });

  it("«зробити A» в картці: варіант стає головним цілим — картинка й назва", async () => {
    // Головна — своя картинка, як у ручному режимі.
    const form = new FormData();
    form.set("file", new Blob([readFileSync(files.a)]), "main.jpg");
    const up = await fetch(`${api.base}/api/jobs/${id}/thumb/upload`, { method: "POST", body: form });
    expect(up.status).toBe(200);
    await api.send("POST", `/api/jobs/${id}/publish`, { action: "save", title: "Головна назва" });

    const before = (await detail(id)).job.state;
    const [c] = before.thumbTest!;
    const mainBytes = readFileSync(before.thumbPath!);

    const res = await api.send("POST", `/api/jobs/${id}/publish`, { action: "promote", variant: 0 });
    expect(res.status).toBe(200);
    const body = res.body as JobDetail;
    const after = body.job.state;

    // Колишня головна переписалась би разом із thumb.png — тож лягла окремим файлом.
    const [former] = after.thumbTest!;
    expect(former).not.toBe(c);
    expect(readFileSync(former!).equals(mainBytes)).toBe(true);
    expect(readFileSync(after.thumbPath!).equals(mainBytes)).toBe(false);

    // Назва переїхала разом із картинкою: C — головна, колишня головна — на місці C.
    expect(after.publishTitle).toBe("Назва C");
    expect(after.publishTitleTest).toEqual(["Головна назва"]);
    const card = body.steps.find((s) => s.key === "publish")!.artifacts.card as { title: string };
    expect(card.title).toBe("Назва C");

    // Крок мініатюри бачить новий набір — не той, що був до обміну.
    const thumb = body.steps.find((s) => s.key === "thumb")!;
    expect(thumb.artifacts.test).toEqual(after.thumbTest);
    expect(thumb.artifacts.path).toBe(after.thumbPath);
  });

  it("у варіанта з назвою «як у A» міняються самі картинки", async () => {
    await api.send("POST", `/api/jobs/${id}/publish`, { action: "save", titleTest: [] });
    const title = (await detail(id)).job.state.publishTitle;

    const res = await api.send("POST", `/api/jobs/${id}/publish`, { action: "promote", variant: 0 });
    expect(res.status).toBe(200);
    const after = (res.body as JobDetail).job.state;
    expect(after.publishTitle).toBe(title);
    expect(after.publishTitleTest ?? []).toEqual([]);
  });

  it("варіанта, якого немає, головним не зробити", async () => {
    const res = await api.send("POST", `/api/jobs/${id}/publish`, { action: "promote", variant: 5 });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("немає такого варіанта");
  });

  it("на кроці мініатюри обміну немає — лише в картці", async () => {
    const [b] = (await detail(id)).job.state.thumbTest!;
    const before = (await detail(id)).job.state.thumbPath;
    await api.send("POST", `/api/jobs/${id}/thumb`, { main: b } as Record<string, unknown>);
    expect((await detail(id)).job.state.thumbPath).toBe(before);
    expect((await detail(id)).job.state.thumbTest).toEqual([b]);
  });
});

describe("клік у серії по кадру з тесту", () => {
  it("кадр стає головним і виходить із тесту разом зі своєю назвою", async () => {
    const id = await createJob("серія з тестом");
    setState(id, {
      thumbCandidates: [files.b, files.c],
      thumbPick: 0,
      thumbTest: [files.c],
      publishTitleTest: ["Назва C"],
    });

    const res = await api.send("POST", `/api/jobs/${id}/thumb`, { pick: 1 });
    expect(res.status).toBe(200);
    const state = (res.body as JobDetail).job.state;
    expect(state.thumbPick).toBe(1);
    expect(state.thumbTest).toEqual([]);
    expect(state.publishTitleTest).toEqual([]);
    expect(existsSync(state.thumbPath!)).toBe(true);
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
      variants: [
        { thumb: files.a, title: "Назва A" },
        { thumb: files.b, title: "Назва B" },
        { thumb: files.c, title: "назва a " },
      ],
    });
  });

  it("мініатюри — копіями з відео в імені, назви — кожна під своєю", async () => {
    const test = (await abTestOf(id))!;
    expect(test.thumbs).toHaveLength(3);
    expect(test.thumbs.map((f) => path.basename(f))).toEqual([
      `ab-${VIDEO}-a.jpg`,
      `ab-${VIDEO}-b.jpg`,
      `ab-${VIDEO}-c.jpg`,
    ]);
    for (const file of test.thumbs) expect(existsSync(file)).toBe(true);
    // Назва C збігається з головною — це «як у A», а не третій варіант.
    expect(test.titles).toEqual(["Назва A", "Назва B", ""]);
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

  it("головну після публікації вже не міняють — відео на каналі", async () => {
    const res = await api.send("POST", `/api/jobs/${id}/publish`, { action: "promote", variant: 0 });
    expect(res.status).toBe(409);
    expect(JSON.stringify(res.body)).toContain("вже на каналі");
  });
});

describe("набір, у якому нема чого тестувати", () => {
  it("без другої мініатюри набору немає — назви без картинок не тестуються", async () => {
    const { createAbTest } = await import("../src/contexts/publishing/public-api");
    const made = await createAbTest({
      jobId: "job-x",
      videoId: "vid-single",
      channelId: CHANNEL,
      variants: [{ thumb: files.a, title: "Одна" }],
    });
    expect(made).toBeNull();
  });

  it("варіант, файлу якого вже немає, випадає разом зі своєю назвою", async () => {
    const { createAbTest } = await import("../src/contexts/publishing/public-api");
    const made = await createAbTest({
      jobId: "job-y",
      videoId: "vid-gone",
      channelId: CHANNEL,
      variants: [
        { thumb: files.a, title: "Назва A" },
        { thumb: path.join(dir, "gone.png"), title: "Назва зниклого" },
        { thumb: files.c, title: "Назва C" },
      ],
    });
    expect(made?.titles).toEqual(["Назва A", "Назва C"]);
  });
});
