import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { JobDetail } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { ClaudeCodeCli } from "../src/contexts/assistant/infrastructure/claude-code/claude-code.cli";
import { startApi, type Api } from "./harness";

/**
 * «Опис і теги» — п'ять варіантів першого рядка опису на вибір.
 *
 * Модель підмінена: справжній `claude` тут не запускається. Перевіряється
 * наше: що просимо п'ять, що опис складено з першого, що варіанти лягають у
 * стан і на панель, а «Інші назви» їх не чіпає. «Ще варіанти» просить лише
 * перший рядок — без показаних раніше й з уточненням людини — і опису не
 * міняє. Старий вигляд відповіді — один рядок `hook` — теж відповідь.
 */

const claude = { run: vi.fn() };
const fakeClaude = { provide: ClaudeCodeCli, useValue: { run: claude.run, isBusy: () => false } };

let api: Api;
const at = FROZEN.getTime();

const ACTS = [
  { id: 1, start: 0, end: 60, text: "Intro about running Qwen on a laptop." },
  { id: 2, start: 60, end: 180, text: "We measure tokens per second on llama.cpp." },
  { id: 3, start: 180, end: 300, text: "Limits, bugs and what to try next." },
];

const HOOKS = [
  "Can a five-year-old laptop really run Qwen 3 at a usable speed?",
  "Everyone says local models need a big GPU, so we put that claim on a laptop.",
  "llama.cpp promises desktop speed on a CPU, and we measured what it costs.",
  "One setting decides whether Qwen crawls or flies on a laptop.",
  "What breaks first when a laptop runs a model meant for a server?",
];

const REPLY = (extra: object) =>
  `Готово.\n${JSON.stringify({
    titles: ["Qwen on a laptop", "Local LLM, no GPU", "llama.cpp tested"],
    chapters: [
      { i: 0, title: "Intro" },
      { i: 1, title: "Testing on llama.cpp" },
      { i: 2, title: "Limits and known bugs" },
    ],
    tags: ["qwen", "llama.cpp", "local llm"],
    hashtags: ["qwen", "llm"],
    ...extra,
  })}`;

const answer = (result: string) => ({
  result,
  costUsd: 0,
  durationMs: 900,
  sessionId: null,
  numTurns: 1,
  usage: { input: 1200, output: 300, cacheWrite: 0, cacheRead: 0 },
  model: "claude-sonnet-5",
});

const state = (job: string) =>
  JSON.parse((api.sqlite.prepare("SELECT state_json FROM jobs WHERE id = ?").get(job) as { state_json: string }).state_json);
const publishOf = async (job: string) =>
  ((await api.ask(`/api/jobs/${job}`)).body as JobDetail).steps.find((s) => s.key === "publish")!;
const act = (job: string, action: string) => api.send("POST", `/api/jobs/${job}/publish`, { action });

beforeAll(async () => {
  api = await startApi((sqlite) => {
    const job = sqlite.prepare(
      `INSERT INTO jobs (id, title, target_sec, voice, state_json, created_at, updated_at) VALUES (?, ?, 360, 'daniil', ?, ?, ?)`,
    );
    const step = sqlite.prepare(
      `INSERT INTO job_steps (job_id, key, idx, mode, status, artifacts_json) VALUES (?, 'publish', 8, 'confirm', 'awaiting_input', '{}')`,
    );
    for (const id of ["five", "old"]) {
      job.run(id, "Qwen на ноутбуці", JSON.stringify({ acts: ACTS, voiceSec: 300 }), at, at);
      step.run(id);
    }
  }, [fakeClaude]);
}, 60_000);

beforeEach(() => {
  claude.run.mockReset();
});

afterAll(async () => {
  await api?.close();
});

describe("варіанти першого рядка опису", () => {
  it("п'ять на вибір: опис — з першого, решта в стані й на панелі", async () => {
    // Повтор і перенос у відповіді — не окремі варіанти.
    claude.run.mockResolvedValue(answer(REPLY({ hooks: [HOOKS[0], ...HOOKS.slice(1, 3), HOOKS[0], `${HOOKS[3]}\n`, HOOKS[4]] })));
    const res = await act("five", "describe");
    expect(res.status).toBeLessThan(300);

    const prompt = (claude.run.mock.calls[0]![0] as { prompt: string }).prompt;
    expect(prompt).toContain("Write FIVE hooks");
    expect(prompt).toContain('"hooks":["..","..","..","..",".."]');

    expect(state("five").publishHookIdeas).toEqual(HOOKS);
    const description = state("five").publishDescription as string;
    expect(description.startsWith(`${HOOKS[0]}\n\n`)).toBe(true);
    expect(description).toContain("1:00 Testing on llama.cpp");

    const step = await publishOf("five");
    expect(step.artifacts).toMatchObject({ hookIdeas: HOOKS, card: { description } });
  });

  it("«Інші назви» варіантів опису не чіпає", async () => {
    claude.run.mockResolvedValue(answer(REPLY({ hooks: ["A different hook nobody asked for?"] })));
    await act("five", "retitle");
    expect(state("five").publishHookIdeas).toEqual(HOOKS);
    expect((state("five").publishDescription as string).startsWith(HOOKS[0]!)).toBe(true);
  });

  it("«Ще варіанти»: п'ять нових замість показаних, з уточненням, опис не міняється", async () => {
    const before = state("five").publishDescription as string;
    // Обраний руками рядок теж «не підійшов» — модель має його бачити.
    const mine = "My own first line that the author typed by hand.";
    const edited = before.replace(HOOKS[0]!, mine);
    const FRESH = ["New hook one?", "New hook two.", "New hook three?", "New hook four."];
    // Один із відповіді — повтор показаного: він не новий.
    claude.run.mockResolvedValue(answer(`{"hooks":${JSON.stringify([...FRESH.slice(0, 2), HOOKS[2], ...FRESH.slice(2)])}}`));

    const res = await api.send("POST", "/api/jobs/five/publish", {
      action: "rehook",
      description: edited,
      note: "коротше і з цифрою",
    });
    expect(res.status).toBeLessThan(300);

    const prompt = (claude.run.mock.calls[0]![0] as { prompt: string }).prompt;
    expect(prompt).toContain("Write FIVE new hooks");
    expect(prompt).toContain("none of them fits");
    for (const old of [...HOOKS, mine]) expect(prompt).toContain(`- ${old}`);
    expect(prompt).toContain("коротше і з цифрою");
    // Лише перший рядок: назв, розділів і тегів не просимо.
    expect(prompt).toContain('{"hooks":["..","..","..","..",".."]}');
    expect(prompt).not.toContain('"titles"');

    const after = state("five");
    expect(after.publishHookIdeas).toEqual(FRESH);
    expect(after.publishHookSeen).toEqual([...HOOKS, mine, ...FRESH]);
    // Опис — той, що надіслали; новий рядок обирає людина.
    expect(after.publishDescription).toBe(edited);
    expect(after.publishTitleIdeas).toEqual(["Qwen on a laptop", "Local LLM, no GPU", "llama.cpp tested"]);
    expect((await publishOf("five")).artifacts).toMatchObject({ hookIdeas: FRESH });
  });

  it("наступний круг пам'ятає всі попередні; самі повтори — відмова, стан не чіпається", async () => {
    claude.run.mockResolvedValue(answer(`{"hooks":${JSON.stringify([HOOKS[0], "New hook one?"])}}`));
    const res = await act("five", "rehook");
    expect(res.status).toBe(502);
    expect(JSON.stringify(res.body)).toContain("нових варіантів модель не дала");

    const prompt = (claude.run.mock.calls[0]![0] as { prompt: string }).prompt;
    expect(prompt).toContain(`- ${HOOKS[4]}`);
    expect(prompt).toContain("- New hook four.");
    // Без уточнення — без блоку уточнення.
    expect(prompt).not.toContain("in their own words");
    expect(state("five").publishHookIdeas).toEqual(["New hook one?", "New hook two.", "New hook three?", "New hook four."]);
  });

  it("старий вигляд відповіді — один рядок, і вибирати нема з чого", async () => {
    claude.run.mockResolvedValue(answer(REPLY({ hook: HOOKS[1] })));
    await act("old", "describe");
    expect(state("old").publishHookIdeas).toEqual([HOOKS[1]]);
    expect((state("old").publishDescription as string).startsWith(`${HOOKS[1]}\n\n`)).toBe(true);
  });
});
