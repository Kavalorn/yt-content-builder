import os from "node:os";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AssetSet, MemeHunt } from "@ycb/contracts";
import { ClaudeCodeCli } from "../src/contexts/assistant/infrastructure/claude-code/claude-code.cli";
import { startApi, type Api } from "./harness";

/**
 * Меми за запитом — Claude шукає, сервер кладе в набір.
 *
 * Модель і сайти з картинками підмінені: справжній `claude` тут не
 * запускається ні разу, у мережу не ходимо. Перевіряється наше: що в промпті
 * запит людини, наявні меми й емоції набору; що завантажене лягає в набір
 * одразу з назвами й емоціями; що дубль, дрібне, битий і ненайдений — у
 * підсумку з причиною, а не в наборі; і що шукати можна лише в наборі мемів.
 */

const claude = { run: vi.fn() };
const fakeClaude = { provide: ClaudeCodeCli, useValue: { run: claude.run, isBusy: () => false } };

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]),
}));

let api: Api;
const MEMES = "memy";

/** Заголовок PNG із розміром — більшого перевірка не читає; `salt` робить файли різними. */
function png(width: number, height: number, salt: number): Buffer {
  const head = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(head, 0);
  head.writeUInt32BE(13, 8);
  head.write("IHDR", 12, "ascii");
  head.writeUInt32BE(width, 16);
  head.writeUInt32BE(height, 20);
  return Buffer.concat([head, Buffer.from([salt])]);
}

const DRAKE = png(600, 600, 1);
const IMAGES: Record<string, Buffer> = {
  "https://i.imgflip.com/stonks.jpg": png(600, 400, 2),
  "https://i.imgflip.com/kid.png": png(500, 500, 3),
  "https://i.imgflip.com/tiny.png": png(120, 120, 4),
  "https://i.imgflip.com/drake-copy.png": DRAKE,
  "https://i.imgflip.com/drake-other.png": png(700, 700, 5),
};

const REPLY = `Знайшов.
${JSON.stringify({
  memes: [
    { url: "https://i.imgflip.com/stonks.jpg", name: "Stonks", aliases: ["Stonks guy"], categories: ["Класика"], tags: ["Гордість", "іронія"] },
    { url: "https://i.imgflip.com/kid.png", name: "Success Kid", aliases: [], categories: ["класика", "реакції"], tags: ["перемога", "радість"] },
    { url: "https://i.imgflip.com/tiny.png", name: "Tiny Meme", tags: ["подив"] },
    { url: "https://i.imgflip.com/drake-copy.png", name: "Drake Approves", tags: ["вибір"] },
    { url: "https://i.imgflip.com/drake-other.png", name: "Drake Hotline Bling", tags: ["вибір"] },
    { url: "https://gone.example/404.png", name: "Gone Meme", tags: ["сум"] },
    { url: "not a url", name: "Broken" },
  ],
  missing: ["Hackerman"],
})}`;

const answer = (result: string) => ({
  result,
  costUsd: 0,
  durationMs: 1500,
  sessionId: null,
  numTurns: 3,
  usage: { input: 2000, output: 400, cacheWrite: 0, cacheRead: 0 },
  model: "claude-sonnet-5",
});

type Opts = { prompt: string; tools?: string[]; cwd: string };
const call = () => claude.run.mock.calls[0]![0] as Opts;

const hunts = (set: string) => api.send("GET", `/api/library/${set}/meme-hunts`);
const sets = async () => (await api.ask("/api/library")).body as AssetSet[];

async function settled(set: string): Promise<MemeHunt> {
  for (let i = 0; i < 100; i++) {
    const list = (await hunts(set)).body as MemeHunt[];
    const hunt = list[list.length - 1];
    if (hunt && hunt.status !== "running") return hunt;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("пошук не скінчився");
}

beforeAll(async () => {
  api = await startApi(undefined, [fakeClaude]);
  await api.send("POST", "/api/library", { name: "Меми" });
  await api.send("POST", "/api/library", { name: "Фото" });

  const form = new FormData();
  form.set("file", new Blob([DRAKE], { type: "image/png" }), "drake.png");
  await fetch(`${api.base}/api/library/${MEMES}/files`, { method: "POST", body: form });
  await api.send("PUT", `/api/library/${MEMES}/files/drake.png`, { aliases: ["Drake Hotline Bling"] });
  await api.send("PUT", `/api/library/${MEMES}/files/drake.png/tags`, { tags: ["вибір", "порівняння"] });
  await api.send("PUT", `/api/library/${MEMES}/files/drake.png/categories`, { categories: ["знаменитості"] });
}, 60_000);

beforeEach(() => {
  claude.run.mockReset();
  claude.run.mockResolvedValue(answer(REPLY));
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith(api.base)) return real(input as never, init);
    const bytes = IMAGES[url];
    return Promise.resolve(
      bytes
        ? new Response(new Uint8Array(bytes), { status: 200, headers: { "content-type": "image/png" } })
        : new Response("нема", { status: 404 }),
    );
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await api?.close();
});

describe("пошук мемів", () => {
  it("знайдене лягає в набір з назвами й емоціями, решта — у підсумку з причиною", async () => {
    const res = await api.send("POST", `/api/library/${MEMES}/meme-hunts`, { prompt: "  Stonks, Success Kid\nі щось про паніку " });
    expect(res.status).toBe(200);
    expect((res.body as MemeHunt[])[0]).toMatchObject({ status: "running", prompt: "Stonks, Success Kid і щось про паніку" });

    const hunt = await settled(MEMES);
    expect(hunt.status).toBe("ready");
    expect(hunt.added).toEqual([
      { file: "stonks.png", label: "Stonks", categories: ["класика"], tags: ["гордість", "іронія"] },
      { file: "success-kid.png", label: "Success Kid", categories: ["класика", "реакції"], tags: ["перемога", "радість"] },
    ]);
    expect(hunt.skipped).toEqual([
      { label: "Tiny Meme", why: "замала: 120 px" },
      { label: "Drake Approves", why: "такий файл уже є в наборі" },
      { label: "Drake Hotline Bling", why: "мем із такою назвою вже є" },
      { label: "Gone Meme", why: expect.stringContaining("404") },
      { label: "Hackerman", why: "Claude не знайшов картинки" },
    ]);

    const files = (await sets()).find((s) => s.id === MEMES)!.files;
    expect(files.map((f) => f.name)).toEqual(["drake.png", "stonks.png", "success-kid.png"]);
    expect(files.find((f) => f.name === "stonks.png")).toMatchObject({
      aliases: ["Stonks", "Stonks guy"],
      categories: ["класика"],
      tags: ["гордість", "іронія"],
      auto: false,
    });

    // Один виклик, з пошуком у мережі, з нейтральної теки.
    expect(claude.run).toHaveBeenCalledTimes(1);
    const opts = call();
    expect(opts.tools).toEqual(["WebSearch", "WebFetch"]);
    expect(opts.cwd).toBe(os.tmpdir());
    expect(opts.prompt).toContain("Stonks, Success Kid і щось про паніку");
    expect(opts.prompt).toContain("- Drake Hotline Bling");
    expect(opts.prompt).toContain("tags already used in the library wherever they fit: вибір, порівняння");
    // Категорії набору — першими в переліку, з якого Claude вибирає.
    expect(opts.prompt).toContain("Pick from: знаменитості, класика, реакції, brainrot");
  });

  it("закритий підсумок зникає, а додане лишається в наборі", async () => {
    const hunt = (await hunts(MEMES)).body as MemeHunt[];
    const res = await api.send("DELETE", `/api/library/${MEMES}/meme-hunts/${hunt[0]!.id}`);
    expect(res.body).toEqual([]);
    expect((await sets()).find((s) => s.id === MEMES)!.files).toHaveLength(3);
  });

  it("Claude не відповів JSON — пошук скінчився, нічого не додано", async () => {
    claude.run.mockResolvedValue(answer("Не вийшло знайти."));
    await api.send("POST", `/api/library/${MEMES}/meme-hunts`, { prompt: "щось дуже рідкісне" });
    const hunt = await settled(MEMES);
    expect(hunt).toMatchObject({ status: "ready", added: [], skipped: [{ why: "Claude не назвав жодного мему" }] });
    await api.send("DELETE", `/api/library/${MEMES}/meme-hunts/${hunt.id}`);
  });

  it("помилка моделі — пошук «не вдався» з причиною", async () => {
    claude.run.mockRejectedValue(new Error("You've hit your limit · resets 5pm"));
    await api.send("POST", `/api/library/${MEMES}/meme-hunts`, { prompt: "Stonks" });
    const hunt = await settled(MEMES);
    expect(hunt.status).toBe("failed");
    expect(hunt.error).toBeTruthy();
    await api.send("DELETE", `/api/library/${MEMES}/meme-hunts/${hunt.id}`);
  });

  it("порожній запит, чужий набір і набір, якого немає, — відмова без виклику", async () => {
    expect((await api.send("POST", `/api/library/${MEMES}/meme-hunts`, { prompt: "  " })).status).toBe(400);
    const foreign = await api.send("POST", "/api/library/foto/meme-hunts", { prompt: "Stonks" });
    expect(foreign.status).toBe(400);
    expect(JSON.stringify(foreign.body)).toContain("лише в наборі мемів");
    expect((await api.send("POST", "/api/library/nope/meme-hunts", { prompt: "Stonks" })).status).toBe(400);
    expect(claude.run).not.toHaveBeenCalled();
  });
});
