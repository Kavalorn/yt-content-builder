import os from "node:os";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FoundRefs } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { ClaudeCodeCli } from "../src/contexts/assistant/infrastructure/claude-code/claude-code.cli";
import { startApi, type Api } from "./harness";

/**
 * Пошук референсів — кнопкою біля поля «Референси».
 *
 * Модель і чужі сайти підмінені: справжній `claude` тут не запускається ні
 * разу. Перевіряється наше: що модель отримує прочитане з форми (і субтитри
 * чужого відео), що їй дано лише пошук і читання сторінок, що наявне не
 * вертається, а «відкривалась» стоїть лише там, де модель справді відкрила.
 */

const claude = { run: vi.fn() };
const fakeClaude = { provide: ClaudeCodeCli, useValue: { run: claude.run, isBusy: () => false } };

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]),
}));

process.env.OPENROUTER_API_KEY = "";
process.env.GROQ_API_KEY = "";

const AI = "UC-refsearch-ai-aaaaaaaaaa";
const DAY = 24 * 3_600_000;

const ARTICLE = `<html><head><title>MiMo v2.6</title></head><body><article><p>${"MiMo v2.6 beats Qwen on four of six benchmarks and runs on a single RTX 4070. ".repeat(6)}</p></article></body></html>`;
const WATCH = "https://www.youtube.com/watch?v=rivalvid001";
const OEMBED = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(WATCH)}`;
const PLAYER = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";
const TRACK = "https://www.youtube.com/api/timedtext?v=rivalvid001&lang=en&kind=asr";

const SITES: Record<string, { status: number; body: string; type?: string }> = {
  "https://blog.example/mimo": { status: 200, body: ARTICLE },
  [OEMBED]: { status: 200, type: "application/json", body: JSON.stringify({ title: "MiMo is insane", author_name: "Rival Tech" }) },
  [PLAYER]: {
    status: 200,
    type: "application/json",
    body: JSON.stringify({
      playabilityStatus: { status: "OK" },
      videoDetails: { shortDescription: "My take on MiMo.", lengthSeconds: "420" },
      captions: { playerCaptionsTracklistRenderer: { captionTracks: [{ baseUrl: TRACK, languageCode: "en", kind: "asr" }] } },
    }),
  },
  [`${TRACK}&fmt=srv1`]: {
    status: 200,
    type: "text/xml",
    body: '<transcript><text start="0" dur="3">MiMo destroys every model out there.</text></transcript>',
  },
};

function sites(base: string) {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith(base)) return real(input as never, init);
    const site = SITES[url];
    return Promise.resolve(
      site
        ? new Response(site.body || null, { status: site.status, headers: { "content-type": site.type ?? "text/html" } })
        : new Response("нема", { status: 404 }),
    );
  });
}

const PAPER = "https://arxiv.org/abs/2610.00001";
const REPO = "https://github.com/XiaomiMiMo/MiMo";

const answer = (result: string) => ({
  result,
  costUsd: 0,
  durationMs: 90_000,
  sessionId: null,
  numTurns: 9,
  usage: { input: 9000, output: 400, cacheWrite: 0, cacheRead: 0 },
  model: "claude-sonnet-5",
});

type Opts = {
  prompt: string;
  tools?: string[];
  allowedTools?: string[];
  disallowedTools?: string[];
  settings?: Record<string, unknown>;
  model: string;
  cwd: string;
  onToolResult?: (name: string, input: unknown, result: { ok: boolean; text: string }) => void;
};
const call = () => claude.run.mock.calls[0]![0] as Opts;

const SONNET = { provider: "anthropic", model: "sonnet" };
let api: Api;
const find = (body: object) => api.send("POST", "/api/references/find", { owner: AI, ...SONNET, ...body });

beforeAll(async () => {
  api = await startApi((sqlite) => {
    sqlite
      .prepare("INSERT INTO youtube_channels (id, title, added_at, niche) VALUES (?, ?, ?, ?)")
      .run(AI, "DevLogic", FROZEN.getTime() - 30 * DAY, "локальні ШІ-моделі");
  }, [fakeClaude]);
}, 60_000);

beforeEach(() => {
  sites(api.base);
  claude.run.mockReset();
  // Модель відкриває статтю й репозиторій, а на третю адресу не ходить; одну з наявних вертає.
  claude.run.mockImplementation(async (opts: Opts) => {
    opts.onToolResult?.("WebFetch", { url: PAPER, prompt: "?" }, { ok: true, text: "MiMo-V2.6 Technical Report" });
    opts.onToolResult?.("WebFetch", { url: "https://dead.example/x" }, { ok: false, text: "404" });
    return answer(
      JSON.stringify([
        { url: PAPER, title: "MiMo-V2.6 Technical Report", kind: "paper", note: "таблиця 3 — шість бенчмарків" },
        { url: REPO, title: "XiaomiMiMo/MiMo", kind: "repo", note: "вимоги до VRAM" },
        { url: "https://blog.example/mimo/", title: "MiMo v2.6", kind: "news", note: "уже є" },
      ]),
    );
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await api?.close();
});

describe("пошук референсів", () => {
  it("модель бачить прочитане з форми й субтитри, шукає лише в мережі; наявне не вертається", async () => {
    const res = await find({
      title: "Why MiMo v2.6 matters for local AI",
      refs: ["https://blog.example/mimo — цифри", WATCH],
      targetSec: 480,
    });
    expect(res.status).toBe(200);
    const body = res.body as FoundRefs;

    expect(body.found).toEqual([
      { url: PAPER, title: "MiMo-V2.6 Technical Report", kind: "paper", note: "таблиця 3 — шість бенчмарків", opened: true },
      { url: REPO, title: "XiaomiMiMo/MiMo", kind: "repo", note: "вимоги до VRAM", opened: false },
    ]);
    expect(body).toMatchObject({ basis: "refs", provider: "anthropic", model: "sonnet", modelTitle: expect.stringMatching(/Sonnet/) });
    expect(body.refs).toEqual([
      { url: "https://blog.example/mimo", read: true, headline: "MiMo v2.6", why: null },
      { url: WATCH, read: true, headline: "MiMo is insane", why: null },
    ]);

    const opts = call();
    // Лише пошук і читання сторінок — ні файлів, ні оболонки.
    expect(opts.tools).toEqual(["WebSearch", "WebFetch"]);
    expect(opts.allowedTools).toEqual(["WebSearch", "WebFetch"]);
    expect(opts.disallowedTools).not.toContain("WebSearch");
    expect(opts.settings).toEqual({ alwaysThinkingEnabled: false });
    expect(opts.model).toBe("sonnet");
    expect(opts.cwd).toBe(os.tmpdir());

    expect(opts.prompt).toContain("MiMo v2.6 beats Qwen on four of six benchmarks");
    expect(opts.prompt).toContain("MiMo destroys every model out there.");
    expect(opts.prompt).toContain("a transcript is a retelling");
    expect(opts.prompt).toContain("Search with WebSearch");
    expect(opts.prompt).toContain("Find up to 8 pages");
  });

  it("без посилань — від назви; не список у відповіді — помилка словами", async () => {
    claude.run.mockResolvedValue(answer("Я не зміг нічого знайти, вибачте."));
    const res = await find({ title: "Why MiMo v2.6 matters", refs: [] });
    expect(res.status).toBe(502);
    expect(res.body).toMatchObject({ error: expect.stringContaining("не списком посилань") });
    expect(call().prompt).toContain("the author has no references yet");
  });

  it("нема від чого шукати або вже нема куди класти — відмова без моделі", async () => {
    const empty = await find({ title: "", refs: [] });
    expect(empty.status).toBe(400);
    expect(empty.body).toMatchObject({ error: expect.stringContaining("нема від чого шукати") });

    const full = await find({ title: "x", refs: Array.from({ length: 12 }, (_, i) => `https://a.example/${i}`) });
    expect(full.status).toBe(400);
    expect(full.body).toMatchObject({ error: expect.stringContaining("уже 12 посилань") });
    expect(claude.run).not.toHaveBeenCalled();
  });
});
