import os from "node:os";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProfilesPayload, TitleIdeas } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { ClaudeCodeCli } from "../src/contexts/assistant/infrastructure/claude-code/claude-code.cli";
import { startApi, type Api } from "./harness";

/**
 * Десять назв для нового відео — кнопкою біля поля «Назва».
 *
 * Модель і чужі сайти підмінені: справжній `claude` тут не запускається ні
 * разу. Перевіряється наше: що в промпт іде прочитане з референсів (і чесно
 * сказано, що не прочитано), що без референсів просимо гачковіший варіант
 * самої назви, що модель — з форми, без інструментів і без міркувань, і що
 * платну модель не запустити повз питання.
 */

const claude = { run: vi.fn() };
const fakeClaude = { provide: ClaudeCodeCli, useValue: { run: claude.run, isBusy: () => false } };

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]),
}));

process.env.OPENROUTER_API_KEY = "";
process.env.GROQ_API_KEY = "";

let api: Api;

const AI = "UC-titles-ai-aaaaaaaaaaaaa";
const RIVAL = "UC-titles-rival-bbbbbbbbb";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (ago: number) => FROZEN.getTime() - ago;

const ARTICLE = `<html><head><title>XTTS v3 benchmark</title></head><body><article><p>${"XTTS v3 needs 6 GB of VRAM and reads a 20-minute story in 90 seconds on an RTX 4070. ".repeat(6)}</p></article></body></html>`;
const WATCH = "https://www.youtube.com/watch?v=rivalvid001";
const OEMBED = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(WATCH)}`;

const SITES: Record<string, { status: number; body: string; type?: string }> = {
  "https://blog.example/tts": { status: 200, body: ARTICLE },
  "https://paywall.example/x": { status: 403, body: "" },
  [OEMBED]: {
    status: 200,
    type: "application/json",
    body: JSON.stringify({ title: "I tried every local TTS", author_name: "Rival Tech" }),
  },
  [WATCH]: {
    status: 200,
    body: '<html><head><meta property="og:description" content="Five TTS models on one GPU."></head></html>',
  },
};

let asked: string[] = [];
function sites() {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith(api.base)) return real(input as never, init);
    asked.push(url);
    const site = SITES[url];
    return Promise.resolve(
      site
        ? new Response(site.body || null, {
            status: site.status,
            headers: { "content-type": site.type ?? "text/html; charset=utf-8" },
          })
        : new Response("нема", { status: 404 }),
    );
  });
}

const TEN = Array.from(
  { length: 10 },
  (_, i) => `${i + 1}. Title idea number ${i + 1}\nANGLE: Кут номер ${i + 1}: що саме покаже відео.`,
).join("\n");

const answer = (result: string) => ({
  result,
  costUsd: 0.002,
  durationMs: 1200,
  sessionId: null,
  numTurns: 1,
  usage: { input: 1500, output: 200, cacheWrite: 0, cacheRead: 0 },
  model: "claude-sonnet-5",
});

type Opts = { prompt: string; tools?: string[]; settings?: Record<string, unknown>; model: string; cwd: string };
const call = (i = 0) => claude.run.mock.calls[i]![0] as Opts;

const SONNET = { provider: "anthropic", model: "sonnet" };
const ideas = (body: object) => api.send("POST", "/api/titles/ideas", { owner: AI, ...SONNET, ...body });

let models: ProfilesPayload["models"] = [];

beforeAll(async () => {
  api = await startApi((sqlite) => {
    sqlite
      .prepare("INSERT INTO youtube_channels (id, title, added_at, niche) VALUES (?, ?, ?, ?)")
      .run(AI, "DevLogic", at(30 * DAY), "локальні ШІ-моделі й озвучка");
    sqlite.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('youtube_active_channel', ?)").run(AI);
    sqlite
      .prepare(
        "INSERT INTO channel_videos (id, title, published_at, first_seen, seen_at, channel_id) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .run("own1", "Запустив Qwen локально на ноутбуці", at(3 * DAY), at(3 * DAY), at(HOUR), AI);

    // Чужий канал ніші з медіаною тисяча переглядів.
    sqlite
      .prepare(
        `INSERT INTO trend_channels (id, title, uploads, added_at, checked_at, median, sample)
         VALUES (?, 'Rival Tech', 'UU-rival', ?, ?, 1000, 12)`,
      )
      .run(RIVAL, at(20 * DAY), at(DAY));
    sqlite
      .prepare("INSERT INTO trend_follows (owner, channel_id, enabled, added_at) VALUES (?, ?, 1, ?)")
      .run(AI, RIVAL, at(20 * DAY));
    const video = sqlite.prepare(
      `INSERT INTO trend_videos (id, channel_id, title, published_at, duration_sec, views, first_seen, seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    video.run("rivalvid001", RIVAL, "I tried every local TTS", at(5 * DAY), 900, 8000, at(5 * DAY), at(HOUR));
    video.run("rivalvid002", RIVAL, "Звичайне відео", at(6 * DAY), 900, 1100, at(6 * DAY), at(HOUR));
    video.run("rivalshort1", RIVAL, "Шортс, що вистрілив", at(4 * DAY), 40, 50_000, at(4 * DAY), at(HOUR));
  }, [fakeClaude]);
  models = ((await api.ask("/api/defaults")).body as ProfilesPayload).models;
}, 60_000);

beforeEach(() => {
  asked = [];
  sites();
  claude.run.mockReset();
  claude.run.mockResolvedValue(answer(TEN));
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await api?.close();
});

describe("назви з референсів", () => {
  it("сервер читає референси сам, а модель отримує текст — без інструментів і міркувань", async () => {
    const res = await ideas({
      title: "Локальний TTS для оповідань",
      refs: [
        "https://blog.example/tts — цифри по VRAM",
        WATCH,
        "https://paywall.example/x",
        "огляд на Reddit, де всі хвалять Kokoro",
      ],
    });
    expect(res.status).toBe(200);
    const body = res.body as TitleIdeas;

    expect(body.basis).toBe("refs");
    expect(body.ideas).toHaveLength(10);
    // Кожна назва — з кутом, з якого писатиметься сценарій.
    expect(body.ideas[0]).toEqual({ title: "Title idea number 1", angle: "Кут номер 1: що саме покаже відео." });
    expect(body).toMatchObject({ provider: "anthropic", model: "sonnet", modelTitle: expect.stringMatching(/Sonnet/) });
    // Рядок без посилання — матеріал для моделі, але не рядок статусу.
    expect(body.refs).toEqual([
      { url: "https://blog.example/tts", read: true, headline: "XTTS v3 benchmark", why: null },
      { url: WATCH, read: true, headline: "I tried every local TTS", why: null },
      { url: "https://paywall.example/x", read: false, headline: null, why: expect.stringMatching(/403/) },
    ]);

    expect(claude.run).toHaveBeenCalledTimes(1);
    const opts = call();
    expect(opts.tools).toEqual([]);
    expect(opts.settings).toEqual({ alwaysThinkingEnabled: false });
    expect(opts.model).toBe("sonnet");
    expect(opts.cwd).toBe(os.tmpdir());

    const prompt = opts.prompt;
    expect(prompt).toContain("XTTS v3 needs 6 GB of VRAM");
    expect(prompt).toContain("The author's note: цифри по VRAM");
    // Чуже відео з нашої ж дошки — з тим, як воно зайшло.
    expect(prompt).toContain("A YouTube video by Rival Tech — 8× its channel's usual views");
    expect(prompt).toContain("Five TTS models on one GPU.");
    expect(prompt).toMatch(/Could not be read \(.*403\)/);
    expect(prompt).toContain("огляд на Reddit, де всі хвалять Kokoro");
    // Канал: ніша й власні назви — мова й голос.
    expect(prompt).toContain("Its topic, in the owner's words: локальні ШІ-моделі й озвучка");
    expect(prompt).toContain("- Запустив Qwen локально на ноутбуці");
    // Що вистрілило в ніші: без шортсів і без звичайного.
    expect(prompt).toContain("- I tried every local TTS — 8× usual views (Rival Tech)");
    expect(prompt).not.toContain("Шортс, що вистрілив");
    expect(prompt).not.toContain("Звичайне відео");
    // Кут — лише з того, що в референсах є.
    expect(prompt).toContain("only what the references really contain");
  });

  it("тривалість: кути під неї, знаки референсів і оцінка, чи вистачить їх без води", async () => {
    claude.run.mockResolvedValue(answer(`FILL: 4 — Цифри по VRAM є, але на 10 хвилин їх замало.\nLENGTH: 4\n${TEN}`));
    const res = await ideas({ title: "Локальний TTS", refs: ["https://blog.example/tts", WATCH], targetSec: 600 });
    expect(res.status).toBe(200);
    const body = res.body as TitleIdeas;

    expect(body.basis).toBe("refs");
    expect(body.ideas).toHaveLength(10);
    expect(body.fill).toEqual({ score: 4, why: "Цифри по VRAM є, але на 10 хвилин їх замало.", minutes: 4 });
    // Стаття цілком і опис відео.
    expect(body.refChars).toBeGreaterThan(6 * 80 + "Five TTS models on one GPU.".length);

    const prompt = call().prompt;
    expect(prompt).toContain("Target length: 10 minutes of narration (about 10500 characters)");
    expect(prompt).toContain(`Together they hold ${body.refChars} characters of text.`);
    expect(prompt).toContain("- sized for 10 minutes of narration");
  });

  it("правка: модель бачить показаний список і правки; галочка «цілком» доходить до промпту", async () => {
    const res = await ideas({
      title: "Локальний TTS",
      refs: ["https://blog.example/tts"],
      full: true,
      notes: ["коротші", "більше цифр"],
      previous: [{ title: "Old title one", angle: "старий кут" }],
      avoid: ["Older title"],
    });
    expect(res.status).toBe(200);
    const prompt = call().prompt;
    expect(prompt).toContain("1. Old title one\n   ANGLE: старий кут");
    expect(prompt).toContain("- коротші\n- більше цифр");
    expect(prompt).toMatch(/Already proposed[^\n]*\n- Older title/);
    expect(prompt).not.toContain("characters in full");
  });

  it("без тривалості — оцінки немає, знаки є", async () => {
    const res = await ideas({ title: "Локальний TTS", refs: ["https://blog.example/tts"] });
    const body = res.body as TitleIdeas;
    expect(body.fill).toBeNull();
    expect(body.refChars).toBeGreaterThan(0);
    expect(call().prompt).not.toContain("FILL");
  });

  it("назву референсу й робочу назву модель повторила — вони не пропозиція; не англійською — теж", async () => {
    claude.run.mockResolvedValue(
      answer(
        `1. I tried every local TTS\n2. Local TTS for storytelling\n3. Локальний TTS для оповідань\n4. First new one\n5. Second new one\n6. Third new one`,
      ),
    );
    const res = await ideas({ title: "Local TTS for storytelling", refs: [WATCH] });
    expect((res.body as TitleIdeas).ideas.map((i) => i.title)).toEqual(["First new one", "Second new one", "Third new one"]);
    expect(call().prompt).toContain("- Language: English, always");
  });

  it("модель склала назви не англійською — відмова словами, а не українські назви", async () => {
    claude.run.mockResolvedValue(answer(`1. Перша назва\n2. Друга назва\n3. Третя назва\n4. Четверта назва`));
    const res = await ideas({ title: "Локальний TTS для оповідань" });
    expect(res.status).toBe(502);
    expect((res.body as { error: string }).error).toContain("не списком англійських назв");
  });

  it("жоден референс не прочитався — гачковіші варіанти самої назви", async () => {
    const res = await ideas({ title: "Локальний TTS для оповідань", refs: ["https://paywall.example/x"] });
    expect(res.status).toBe(200);
    expect((res.body as TitleIdeas).basis).toBe("title");
    expect(call().prompt).not.toContain("<references>");
  });

  it("не прочиталось нічого, а назви й опису немає — відмова, модель не кличеться", async () => {
    const res = await ideas({ refs: ["https://paywall.example/x"] });
    expect(res.status).toBe(502);
    expect((res.body as { error: string }).error).toMatch(/жодного референсу/);
    expect(claude.run).not.toHaveBeenCalled();
  });
});

describe("назви без референсів", () => {
  it("та сама тема, гостріший гачок — і нікуди не ходимо", async () => {
    const res = await ideas({ title: "Локальний TTS для оповідань", description: "що ламається на довгих текстах" });
    expect(res.status).toBe(200);
    expect((res.body as TitleIdeas).basis).toBe("title");
    expect((res.body as TitleIdeas).refs).toEqual([]);
    expect(asked).toEqual([]);

    const prompt = call().prompt;
    expect(prompt).toContain("Working title: Локальний TTS для оповідань");
    expect(prompt).toContain("Brief from the author: що ламається на довгих текстах");
    expect(prompt).toContain("more clickable");
  });

  it("«ще 10» передає вже запропоноване, щоб не повторювалось", async () => {
    await ideas({ title: "Локальний TTS", avoid: ["Стара пропозиція"] });
    expect(call().prompt).toMatch(/Already proposed[^\n]*\n- Стара пропозиція/);
  });

  it("готовий текст озвучки — основа замість референсів", async () => {
    const res = await ideas({
      title: "Локальний TTS",
      refs: ["https://blog.example/tts"],
      script: "Сьогодні порівнюємо п'ять моделей озвучки на одній відеокарті.",
    });
    expect((res.body as TitleIdeas).basis).toBe("script");
    expect(asked).toEqual([]);
    expect(call().prompt).toContain("<narration>");
    // Відео вже написане: кут не просимо, і в «Опис» нічого не ляже.
    expect(call().prompt).not.toContain("ANGLE");
    expect((res.body as TitleIdeas).ideas[0]!.angle).toBe("");
  });

  it("порожня форма — 400", async () => {
    const res = await ideas({ title: "  ", refs: [] });
    expect(res.status).toBe(400);
    expect(claude.run).not.toHaveBeenCalled();
  });

  it("модель відповіла не списком — відмова словами", async () => {
    claude.run.mockResolvedValue(answer("Вибачте, не можу."));
    const res = await ideas({ title: "Локальний TTS" });
    expect(res.status).toBe(502);
    expect((res.body as { error: string }).error).toMatch(/не списком/);
  });

  it("ліміт моделі — словами", async () => {
    claude.run.mockRejectedValue(new Error("You've hit your limit · resets 5pm"));
    const res = await ideas({ title: "Локальний TTS" });
    expect(res.status).toBe(429);
    expect((res.body as { error: string }).error).toMatch(/ліміт моделі/);
  });
});

describe("модель", () => {
  it("платна без підтвердження — 409 з ціною; незнайома — 400; без ключа — 409", async () => {
    const paid = models.find((m) => m.provider === "openrouter" && m.confirm && !m.unavailable);
    expect(paid, "у знімку каталогу немає платної моделі OpenRouter").toBeTruthy();

    const refused = await ideas({ title: "Локальний TTS", provider: "openrouter", model: paid!.id });
    expect(refused.status).toBe(409);
    expect((refused.body as { error: string }).error).toMatch(/платна модель|немає ключа/);

    expect((await ideas({ title: "Локальний TTS", model: "no-such-model" })).status).toBe(400);
    expect((await ideas({ title: "Локальний TTS", provider: "openai", model: "gpt" })).status).toBe(400);

    const free = models.find((m) => m.provider === "openrouter" && !m.confirm && !m.unavailable);
    if (free) {
      const nokey = await ideas({ title: "Локальний TTS", provider: "openrouter", model: free.id });
      expect(nokey.status).toBe(409);
      expect((nokey.body as { error: string }).error).toMatch(/немає ключа OpenRouter/);
    }
    expect(claude.run).not.toHaveBeenCalled();
  });
});

describe("назви з дослідження", () => {
  const REPORT = {
    name: "Local TTS.docx",
    text: [
      "# Local TTS in 2026",
      "XTTS v3 needs 6 GB of VRAM and reads a 20-minute story in 90 seconds.",
      "Kokoro runs on a CPU and loses only on emotional prosody.",
      "## Works cited",
      "1. Secret benchmark tail, https://tail.example/never-in-prompt",
    ].join("\n\n"),
  };

  it("звіт — основа: назви з кутом, без хвоста «Works cited», навіть без робочої назви", async () => {
    const res = await ideas({ research: REPORT });
    expect(res.status).toBe(200);
    const body = res.body as TitleIdeas;
    expect(body.basis).toBe("research");
    expect(body.ideas[0]).toEqual({ title: "Title idea number 1", angle: "Кут номер 1: що саме покаже відео." });
    expect(asked).toEqual([]);

    const prompt = call().prompt;
    expect(prompt).toContain('A research report the author prepared for this video ("Local TTS.docx")');
    expect(prompt).toContain("Kokoro runs on a CPU and loses only on emotional prosody.");
    expect(prompt).not.toContain("tail.example");
    expect(prompt).toContain("Each title picks one story the report really supports");
    expect(prompt).toContain("only what the research report really contains");
    expect(prompt).not.toContain("<references>");
  });

  it("звіт і референси — разом: референси читаються й ідуть додатком", async () => {
    const res = await ideas({ research: REPORT, refs: ["https://blog.example/tts — цифри по VRAM"] });
    const body = res.body as TitleIdeas;
    expect(body.basis).toBe("research");
    expect(body.refs).toEqual([{ url: "https://blog.example/tts", read: true, headline: "XTTS v3 benchmark", why: null }]);
    const prompt = call().prompt;
    expect(prompt).toContain("<research>");
    expect(prompt).toContain("<references>");
    expect(prompt).toContain("The author's note: цифри по VRAM");
  });

  it("готовий текст озвучки важить більше за звіт", async () => {
    const res = await ideas({ research: REPORT, script: "The narration is already written. ".repeat(10) });
    expect((res.body as TitleIdeas).basis).toBe("script");
    expect(call().prompt).not.toContain("<research>");
  });
});

describe("оцінка назви", () => {
  const REPORT = { name: "Local TTS.docx", text: "XTTS v3 needs 6 GB of VRAM. Kokoro runs on a CPU." };
  const check = (body: object) => api.send("POST", "/api/titles/check", { owner: AI, ...SONNET, ...body });

  it("той самий матеріал і модель, що в «10 назв»: оцінка з поясненням", async () => {
    claude.run.mockResolvedValue(
      answer("SCORE: 6\nVERDICT: Звіт про VRAM, а назва обіцяє швидкість.\nHAS: 6 ГБ VRAM у XTTS v3\nMISSING: замірів швидкості немає\nFIX: «Kokoro vs XTTS: VRAM, not speed»"),
    );
    const res = await check({
      title: "Kokoro is 5x faster than XTTS",
      description: "Особистий тест швидкості",
      research: REPORT,
      refs: ["https://blog.example/tts"],
      targetSec: 600,
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      score: 6,
      verdict: "Звіт про VRAM, а назва обіцяє швидкість.",
      has: ["6 ГБ VRAM у XTTS v3"],
      missing: ["замірів швидкості немає"],
      fix: "«Kokoro vs XTTS: VRAM, not speed»",
      basis: "research",
      refs: [{ url: "https://blog.example/tts", read: true, headline: "XTTS v3 benchmark", why: null }],
      provider: "anthropic",
      model: "sonnet",
    });

    const opts = call();
    expect(opts.tools).toEqual([]);
    expect(opts.settings).toEqual({ alwaysThinkingEnabled: false });
    expect(opts.prompt).toContain("Title: Kokoro is 5x faster than XTTS");
    expect(opts.prompt).toContain("Особистий тест швидкості");
    expect(opts.prompt).toContain("Kokoro runs on a CPU.");
    expect(opts.prompt).toContain("XTTS v3 needs 6 GB of VRAM and reads a 20-minute story");
    expect(opts.prompt).toContain("Target length: 10 minutes");
  });

  it("без назви — відмова без виклику; модель без оцінки — 502", async () => {
    const empty = await check({ title: "  ", research: REPORT });
    expect(empty.status).toBe(400);
    expect((empty.body as { error: string }).error).toContain("спершу назва");
    expect(claude.run).not.toHaveBeenCalled();

    claude.run.mockResolvedValue(answer("Назва гарна, пишіть."));
    const vague = await check({ title: "Local TTS" });
    expect(vague.status).toBe(502);
    expect((vague.body as { error: string }).error).toContain("не поставила оцінку");
  });
});
