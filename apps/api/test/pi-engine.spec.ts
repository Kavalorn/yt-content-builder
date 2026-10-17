import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Profile } from "@ycb/contracts";
import type { CallSpec } from "../src/contexts/assistant/domain/engine/model-engine";
import type { ModelProgress } from "../src/contexts/assistant/domain/progress/model-progress";
import { FileProviderKeyStore } from "../src/contexts/assistant/infrastructure/provider-keys/file-provider-key.store";
import { PiRetryPolicy, type RetryPolicy } from "../src/contexts/assistant/infrastructure/pi/pi-retry.policy";
import { PiRetryingStream } from "../src/contexts/assistant/infrastructure/pi/pi-retrying.stream";
import { PiTranscriptWriter } from "../src/contexts/assistant/infrastructure/pi/pi-transcript.writer";
import type { PiRuntime } from "../src/contexts/assistant/infrastructure/pi/pi.runtime";
import { PiToolkit } from "../src/contexts/assistant/infrastructure/pi/tools/pi.toolkit";

/**
 * Рушій чужих моделей — на підставному провайдері.
 *
 * Перевіряється те, заради чого рушій узагалі писався: крок не повинен
 * помічати, ким його виконали. Тобто події агента мусять стати тим самим живим
 * знімком, вартість — тим самим числом у книзі викликів, а ліміт — тим самим
 * типом помилки, що й у CLI.
 *
 * Провайдер тут підставний (`fauxProvider` з pi-ai): ні мережі, ні ключів, ні
 * грошей. Перевірити переклад подій інакше можна було б лише за гроші — і лише
 * після того, як щось уже зламалось.
 */

// Браузер для сторінок з JavaScript підмінений: сам він — у `platform/browser.spec.ts`.
const browser = vi.hoisted(() => ({ renderPage: vi.fn() }));
vi.mock("../src/platform/browser", () => ({ renderPage: browser.renderPage }));

type Engine = typeof import("../src/contexts/assistant/infrastructure/pi/pi.engine");
type Pi = import("../src/contexts/assistant/infrastructure/pi/pi.runtime").Pi;

let PiEngine: Engine["PiEngine"];
let ai: typeof import("@earendil-works/pi-ai");
let core: typeof import("@earendil-works/pi-agent-core");

/** Профіль, який приїжджає в рушій: провайдер чужий, модель підставна. */
const PROFILE: Profile = {
  provider: "openrouter",
  model: "faux-free",
  effort: "medium",
  overridden: false,
};

/** Без перепитувань: у цих перевірках цікава сама відповідь, а не терпіння. */
const NO_RETRY = { enabled: false, maxRetries: 0, baseDelayMs: 0, maxAgentDelayMs: 0, sharedPoolDelayMs: 0, maxStallMs: 0 };

const spec = (patch: Partial<CallSpec> = {}): CallSpec => ({
  prompt: "зроби щось",
  cwd: process.cwd(),
  tools: "none",
  ...patch,
});

/**
 * Колекція з єдиним провайдером — підставним, але під іменем справжнього.
 *
 * Ім'я має значення: рушій шукає модель у провайдері з профілю, і якби faux
 * зареєструвався під своїм іменем, перевірявся б не той шлях, яким ходить
 * робота.
 */
async function fake(
  responses: unknown[],
  /** Швидкість видачі: повільна потрібна там, де перевіряються знімки по ходу. */
  tokensPerSecond = 5000,
): Promise<{ pi: Pi; faux: ReturnType<typeof ai.fauxProvider> }> {
  const faux = ai.fauxProvider({
    provider: "openrouter",
    tokensPerSecond,
    models: [{ id: "faux-free", name: "Faux Free", cost: { input: 3, output: 15, cacheRead: 0, cacheWrite: 0 } }],
  });
  const models = ai.createModels();
  models.setProvider(faux.provider);
  faux.setResponses(responses as never[]);
  return { pi: { ai, core, models } as Pi, faux };
}

/** Рушій зі справжніми інструментами й ключами, але з підставним pi і своєю політикою перепитувань. */
const piEngine = (pi: Pi, policy?: RetryPolicy) =>
  new PiEngine(
    { load: async () => pi } as unknown as PiRuntime,
    new FileProviderKeyStore(),
    policy ? ({ current: () => policy } as PiRetryPolicy) : new PiRetryPolicy(),
    new PiToolkit(),
    new PiTranscriptWriter(),
  );

beforeAll(async () => {
  // Ключ рушій питає перед першим запитом — підставному провайдеру він не
  // потрібен, але шлях перевірки той самий, що й у роботі.
  process.env.OPENROUTER_API_KEY = "test-key";

  const { importEsm } = await import("../src/platform/esm");
  ai = await importEsm("@earendil-works/pi-ai");
  core = await importEsm("@earendil-works/pi-agent-core");
  ({ PiEngine } = await import("../src/contexts/assistant/infrastructure/pi/pi.engine"));
}, 60_000);

describe("рушій pi", () => {
  it("віддає сказане словами, вартість і токени", async () => {
    const { pi } = await fake([ai.fauxAssistantMessage([ai.fauxText("Готово.")])]);
    const res = await piEngine(pi).run(PROFILE, spec());

    expect(res.result).toBe("Готово.");
    expect(res.numTurns).toBe(1);
    expect(res.usage.input).toBeGreaterThan(0);
    expect(res.usage.output).toBeGreaterThan(0);
    // Ціна порахована самим pi за каталогом — нам лишається її не загубити.
    expect(res.costUsd).toBeGreaterThan(0);
    expect(res.model).toBe("faux-free");
  });

  /*
   * Відповіддю кроку має бути підсумок, а не те, що модель сказала дорогою.
   * Крок сцен читає з неї ознаку завершеності, крок публікації — JSON картки;
   * узяти замість цього першу репліку означало б розбирати «зараз подивлюсь».
   */
  it("відповідь — остання репліка, а не перша", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage(
        [ai.fauxText("Спершу подивлюсь."), ai.fauxToolCall("read", { path: "package.json" })],
        { stopReason: "toolUse" },
      ),
      ai.fauxAssistantMessage([ai.fauxText("Ось підсумок.")]),
    ]);
    const res = await piEngine(pi).run(PROFILE, spec({ tools: "read-only" }));
    expect(res.result).toBe("Ось підсумок.");
  }, 60_000);

  it("події стають живим знімком: фази, ходи, інструмент", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage(
        [ai.fauxThinking("міркую"), ai.fauxToolCall("read", { path: "package.json" })],
        { stopReason: "toolUse" },
      ),
      ai.fauxAssistantMessage([ai.fauxText("Прочитав.")]),
    ]);

    const live: ModelProgress[] = [];
    const tools: string[] = [];
    const res = await piEngine(pi).run(
      PROFILE,
      spec({
        // Справжні інструменти pi, у пісочниці теки сервера: так перевіряється
        // й те, що вони взагалі піднімаються з нашого коду.
        tools: "read-only",
        cwd: path.resolve(process.cwd()),
        onProgress: (snapshot) => live.push(snapshot),
        onTool: (name) => tools.push(name),
      }),
    );

    expect(tools).toEqual(["read"]);
    expect(live.map((l) => l.phase)).toContain("thinking");
    expect(live.map((l) => l.phase)).toContain("tool");
    expect(live.at(-1)?.turns).toBe(2);
    expect(res.numTurns).toBe(2);
    // Перший імпорт справжніх інструментів pi поволі: пакет великий.
  }, 60_000);

  /*
   * Прочитаним джерело рахується за результатом, а не за викликом. Сторінка
   * MiMo (mimo.xiaomi.com) відповідала 200 і віддавала оболонку, яку малює
   * JavaScript: інструмент повертав моделі лише «MiMo-V2.6 | Xiaomi» як успіх,
   * а крок ставив джерелу «прочитано».
   */
  it("WebFetch: оболонку JavaScript читає браузер; не допоміг — відмова з причиною; 404 — відмова", async () => {
    const shell = `<!doctype html><html><head><title>MiMo-V2.6 | Xiaomi</title>
      <meta name="description" content="Frontier intelligence, all the modalities."></head>
      <body><div id="root"></div><script src="/static/app.js"></script></body></html>`;
    const article = `<html><body><article><p>${"MiMo V2.6 Flash has 311B parameters with 15B active. ".repeat(8)}</p></article></body></html>`;
    const pages: Record<string, Response> = {
      "https://mimo.example/v2-6": new Response(shell, { headers: { "content-type": "text/html" } }),
      "https://empty.example/app": new Response(shell, { headers: { "content-type": "text/html" } }),
      "https://blog.example/mimo": new Response(article, { headers: { "content-type": "text/html; charset=utf-8" } }),
    };
    browser.renderPage.mockReset();
    browser.renderPage.mockImplementation(async (url: string) => {
      if (url !== "https://mimo.example/v2-6") throw new Error("браузер тут вимкнено");
      return { url, title: "MiMo-V2.6 | Xiaomi", text: "Introducing MiMo-V2.6 series. ".repeat(20), html: "" };
    });
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input: string | URL | Request) =>
        pages[String(input)] ?? new Response("нема", { status: 404 }),
      );

    const { pi } = await fake([
      ai.fauxAssistantMessage(
        [
          ai.fauxToolCall("WebFetch", { url: "https://mimo.example/v2-6" }),
          ai.fauxToolCall("WebFetch", { url: "https://empty.example/app" }),
          ai.fauxToolCall("WebFetch", { url: "https://blog.example/mimo" }),
          ai.fauxToolCall("WebFetch", { url: "https://mimo.example/gone" }),
        ],
        { stopReason: "toolUse" },
      ),
      ai.fauxAssistantMessage([ai.fauxText("Готово.")]),
    ]);

    const results: { url: string; ok: boolean; text: string }[] = [];
    try {
      await piEngine(pi).run(
        PROFILE,
        spec({
          web: true,
          onToolResult: (name, input, result) =>
            name === "WebFetch" && results.push({ url: (input as { url: string }).url, ...result }),
        }),
      );
    } finally {
      fetchSpy.mockRestore();
    }

    const by = (url: string) => results.find((r) => r.url === url);
    // Оболонку відкрив браузер — модель отримала текст, а не заголовок вкладки.
    expect(by("https://mimo.example/v2-6")).toMatchObject({ ok: true });
    expect(by("https://mimo.example/v2-6")!.text).toContain("Introducing MiMo-V2.6 series");
    // Браузер не допоміг — відмова, і те мало, що на сторінці є: заголовок і метаопис.
    expect(by("https://empty.example/app")).toMatchObject({ ok: false });
    expect(by("https://empty.example/app")!.text).toMatch(/малює JavaScript; відкрити в браузері не вийшло/);
    expect(by("https://empty.example/app")!.text).toContain("MiMo-V2.6 | Xiaomi");
    expect(by("https://empty.example/app")!.text).toContain("Frontier intelligence");
    expect(by("https://blog.example/mimo")).toMatchObject({ ok: true });
    expect(by("https://blog.example/mimo")!.text).toContain("311B parameters");
    expect(by("https://mimo.example/gone")).toMatchObject({ ok: false });
    expect(by("https://mimo.example/gone")!.text).toMatch(/404/);
  }, 60_000);

  it("вичерпаний ліміт — окремий тип помилки, а не поламаний код", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "429 rate limit exceeded for free models" }),
    ]);
    const { LimitError } = await import("../src/contexts/assistant/domain/limits/limit.error");

    await expect(
      piEngine(pi, NO_RETRY).run(PROFILE, spec()),
    ).rejects.toBeInstanceOf(LimitError);
  });

  it("скасування кроку зупиняє виклик", async () => {
    const { pi } = await fake([ai.fauxAssistantMessage([ai.fauxText("не встигну")])]);
    const ctrl = new AbortController();
    ctrl.abort();

    await expect(
      piEngine(pi).run(PROFILE, spec({ signal: ctrl.signal })),
    ).rejects.toThrow("скасовано");
  });

  it("без ключа каже, куди його покласти", async () => {
    const { pi } = await fake([ai.fauxAssistantMessage([ai.fauxText("нічого")])]);
    const saved = process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    try {
      await expect(piEngine(pi).run(PROFILE, spec())).rejects.toThrow(
        ".secrets/providers.json",
      );
    } finally {
      process.env.OPENROUTER_API_KEY = saved;
    }
  });

  it("невідома модель — зрозуміла відмова, а не мовчазна підміна", async () => {
    const { pi } = await fake([ai.fauxAssistantMessage([ai.fauxText("нічого")])]);
    await expect(
      piEngine(pi).run({ ...PROFILE, model: "нема-такої" }, spec()),
    ).rejects.toThrow("невідома провайдеру openrouter");
  });
});

/*
 * Перепитування чужого провайдера.
 *
 * Числа в конфігу великі (сто спроб, до десяти хвилин паузи), тож тут політика
 * своя: перевіряється поведінка, а не терпіння. Класифікатор помилок і
 * розрахунок затримки — з pi, і саме тому важливо переконатись, що ми питаємо
 * його там, де треба: заминку перечікуємо, вичерпану квоту — ні.
 */
describe("перепитування", () => {
  const patient = { enabled: true, maxRetries: 3, baseDelayMs: 1, maxAgentDelayMs: 4, sharedPoolDelayMs: 4, maxStallMs: 600_000 };

  const engine = (pi: Pi, policy = patient) => piEngine(pi, policy);

  it("заминка провайдера — чекаємо й пробуємо ще", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "Provider returned error" }),
      ai.fauxAssistantMessage([ai.fauxText("З другого разу вийшло.")]),
    ]);

    const waits: { attempt: number; delayMs: number; error: string }[] = [];
    const res = await engine(pi).run(
      PROFILE,
      spec({ onRetry: (attempt, _max, delayMs, error) => waits.push({ attempt, delayMs, error }) }),
    );

    expect(res.result).toBe("З другого разу вийшло.");
    expect(waits).toHaveLength(1);
    expect(waits[0]).toMatchObject({ attempt: 1, delayMs: 1 });
    expect(waits[0]!.error).toContain("Provider returned error");
  });

  it("затримка росте вдвічі й упирається в стелю", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "rate limit" }),
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "rate limit" }),
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "rate limit" }),
      ai.fauxAssistantMessage([ai.fauxText("нарешті")]),
    ]);

    const delays: number[] = [];
    await engine(pi).run(PROFILE, spec({ onRetry: (_a, _m, delayMs) => delays.push(delayMs) }));

    // 1, 2, 4 — і четверта була б 8, але стеля 4.
    expect(delays).toEqual([1, 2, 4]);
  });

  /*
   * Чужий котел — окремий випадок, і саме він коштував живого прогону.
   *
   * Спільний безкоштовний пул відкривається на секунди, тож відступати перед
   * ним означає рідше кидати монету: за півгодини подвоєння дає сім спроб
   * замість шістдесяти. Тому для цього виду відмов затримка впирається у свою,
   * невелику стелю — при незмінному бюджеті спроб.
   */
  it("зайнятий спільний пул не відсуває спроби вдвічі", async () => {
    const busy = () =>
      ai.fauxAssistantMessage([], {
        stopReason: "error",
        errorMessage:
          '429: {"message":"Provider returned error","code":429,"metadata":{"raw":"qwen/qwen3.8-27b:free is temporarily rate-limited upstream.","provider_name":"ModelRun","limit_source":"upstream_provider_shared_pool"}}',
      });
    const { pi } = await fake([
      busy(),
      busy(),
      busy(),
      ai.fauxAssistantMessage([ai.fauxText("вікно відкрилось")]),
    ]);

    const policy = { enabled: true, maxRetries: 5, baseDelayMs: 4, maxAgentDelayMs: 1_000, sharedPoolDelayMs: 6, maxStallMs: 600_000 };
    const delays: number[] = [];
    const res = await engine(pi, policy).run(
      PROFILE,
      spec({ onRetry: (_a, _m, delayMs) => delays.push(delayMs) }),
    );

    expect(res.result).toBe("вікно відкрилось");
    // Без стелі було б 4, 8, 16 — тут третя й друга впираються в шість.
    expect(delays).toEqual([4, 6, 6]);
  });

  it("вичерпана квота не перепитується — відповідь не зміниться до півночі", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "quota exceeded for free models today" }),
      ai.fauxAssistantMessage([ai.fauxText("сюди не дійде")]),
    ]);

    const waits: number[] = [];
    await expect(
      engine(pi).run(PROFILE, spec({ onRetry: (attempt) => waits.push(attempt) })),
    ).rejects.toThrow();
    expect(waits).toEqual([]);
  });

  /*
   * Groq на ліміті токенів за хвилину дописує посилання на `settings/billing`,
   * і pi за словом «billing» брав це за вичерпану квоту: кожен зміст новини,
   * що впирався в хвилинне вікно, падав одразу, хоча Groq сам казав «за 6 с».
   */
  it("названа провайдером пауза перечікується, навіть коли pi бачить у тексті billing", async () => {
    const tpm = (wait: string) =>
      ai.fauxAssistantMessage([], {
        stopReason: "error",
        errorMessage: `429: {"message":"Rate limit reached for model \`openai/gpt-oss-120b\` on tokens per minute (TPM): Limit 8000, Used 6875, Requested 1925. Please try again in ${wait}. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing","type":"tokens","code":"rate_limit_exceeded"}`,
      });
    const { pi } = await fake([tpm("0.02s"), ai.fauxAssistantMessage([ai.fauxText("дочекались")])]);

    const policy = { ...patient, maxAgentDelayMs: 1_000 };
    const delays: number[] = [];
    const res = await engine(pi, policy).run(PROFILE, spec({ onRetry: (_a, _m, delayMs) => delays.push(delayMs) }));

    expect(res.result).toBe("дочекались");
    // Названі 20 мс і запас зверху — а не подвоєння від бази.
    expect(delays).toEqual([520]);
  });

  it("названа пауза довша за стелю — це добовий ліміт, його не перечікуємо", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], {
        stopReason: "error",
        errorMessage:
          "429: Rate limit reached on tokens per day (TPD). Please try again in 23m4.5s. Upgrade at https://console.groq.com/settings/billing",
      }),
      ai.fauxAssistantMessage([ai.fauxText("сюди не дійде")]),
    ]);

    const waits: number[] = [];
    await expect(
      engine(pi, { ...patient, maxAgentDelayMs: 1_000 }).run(PROFILE, spec({ onRetry: (attempt) => waits.push(attempt) })),
    ).rejects.toThrow("TPD");
    expect(waits).toEqual([]);
  });

  it("коли спроби скінчились — помилка того ж типу, що й у підписки", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "429 rate limit" }),
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "429 rate limit" }),
    ]);
    const { LimitError } = await import("../src/contexts/assistant/domain/limits/limit.error");

    await expect(
      engine(pi, { ...patient, maxRetries: 1 }).run(PROFILE, spec()),
    ).rejects.toBeInstanceOf(LimitError);
  });

  it("скасування посеред паузи зупиняє крок, а не чекає стелі", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "overloaded" }),
      ai.fauxAssistantMessage([ai.fauxText("не знадобиться")]),
    ]);

    const ctrl = new AbortController();
    const slow = { enabled: true, maxRetries: 3, baseDelayMs: 30_000, maxAgentDelayMs: 60_000, sharedPoolDelayMs: 60_000, maxStallMs: 600_000 };
    const started = Date.now();
    const run = engine(pi, slow).run(
      PROFILE,
      spec({ signal: ctrl.signal, onRetry: () => setTimeout(() => ctrl.abort(), 10) }),
    );

    await expect(run).rejects.toThrow("скасовано");
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  /*
   * Межа часу кроку мусить будити й паузу, а не лише агента. Інакше
   * недоспаний ретрай прокинеться після таймауту й зробить ще один запит —
   * уже нікому не потрібний, зате оплачений.
   */
  it("межа часу перериває паузу, а не тільки виклик", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "overloaded" }),
      ai.fauxAssistantMessage([ai.fauxText("не знадобиться")]),
    ]);

    const slow = { enabled: true, maxRetries: 3, baseDelayMs: 30_000, maxAgentDelayMs: 60_000, sharedPoolDelayMs: 60_000, maxStallMs: 600_000 };
    const started = Date.now();

    await expect(engine(pi, slow).run(PROFILE, spec({ timeoutMs: 50 }))).rejects.toThrow();
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it("вимкнена політика — жодної другої спроби", async () => {
    const { pi } = await fake([
      ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: "overloaded" }),
      ai.fauxAssistantMessage([ai.fauxText("не дійде")]),
    ]);

    const waits: number[] = [];
    await expect(
      engine(pi, { ...patient, enabled: false }).run(
        PROFILE,
        spec({ onRetry: (attempt) => waits.push(attempt) }),
      ),
    ).rejects.toThrow("overloaded");
    expect(waits).toEqual([]);
  });
});

/**
 * Терпіння на весь виклик, а не на один хід.
 *
 * Перевіряється тут прямо обгортка, без агента: саме вона тримає лічильник, і
 * саме її поведінка на межі бюджету коштувала живого прогону — крок стояв
 * годину, бо кожен новий хід починав відлік спроб заново.
 */
describe("глухий простій", () => {
  const POOL_429 =
    '429: {"message":"Provider returned error","metadata":{"limit_source":"upstream_provider_shared_pool","provider_name":"ModelRun"}}';

  const busy = () => ai.fauxAssistantMessage([], { stopReason: "error", errorMessage: POOL_429 });
  const fine = (text: string) => ai.fauxAssistantMessage([ai.fauxText(text)]);

  const CONTEXT = { messages: [{ role: "user", content: [{ type: "text", text: "питання" }] }] };

  /** Один хід агента: покликати обгортку й дочекатись підсумкової відповіді. */
  const run = async (stream: ReturnType<typeof PiRetryingStream.wrap>, pi: Pi) => {
    const model = pi.models.getModel("openrouter", "faux-free");
    const out = stream(model as never, CONTEXT as never, {} as never);
    for await (const _ of out as never) { /* дочитуємо потік */ }
    return (out as never as { result: () => Promise<{ stopReason: string }> }).result();
  };

  const policy = {
    enabled: true,
    maxRetries: 50,
    baseDelayMs: 4,
    maxAgentDelayMs: 100,
    sharedPoolDelayMs: 4,
    maxStallMs: 10,
  };

  it("обриває перепитування, не чекаючи сотні спроб", async () => {
    const { pi, faux } = await fake([]);
    faux.setResponses(Array.from({ length: 30 }, busy) as never[]);

    const waits: number[] = [];
    const message = await run(
      PiRetryingStream.wrap(pi, policy, undefined, (_a, _m, delayMs) => waits.push(delayMs)),
      pi,
    );

    expect(message.stopReason).toBe("error");
    // 4 + 4 + 4 = 12 — більше за бюджет у 10, тож третя пауза остання.
    expect(waits).toEqual([4, 4, 4]);
  });

  /*
   * Головне в бюджеті — що він про простій ПОСПІЛЬ. Крок, який іде й лише
   * інколи перечікує заминку, здоровий, і вбивати його через годину роботи
   * було б гірше за саму заминку.
   */
  it("вдала відповідь обнуляє терпіння", async () => {
    const { pi, faux } = await fake([]);
    faux.setResponses([
      busy(), busy(), fine("перший хід"),
      busy(), busy(), fine("другий хід"),
    ] as never[]);

    const waits: number[] = [];
    const stream = PiRetryingStream.wrap(pi, policy, undefined, (_a, _m, delayMs) => waits.push(delayMs));

    const first = await run(stream, pi);
    const second = await run(stream, pi);

    expect(first.stopReason).not.toBe("error");
    expect(second.stopReason).not.toBe("error");
    // Чотири паузи по 4 мс — разом 16, і це більше за бюджет: без обнулення
    // другий хід не дійшов би до відповіді.
    expect(waits).toEqual([4, 4, 4, 4]);
  });
});

/**
 * Лічильник токенів мусить ворушитись по ходу.
 *
 * Справжнє число виходу приходить аж наприкінці репліки, а репліка на кроці
 * сцен пишеться хвилинами: до того знімок стояв, і збоку це не відрізнити від
 * зависання. Тому по дельтах іде оцінка — і головна пастка тут у тому, щоб
 * вона не склалась із підтвердженим числом.
 */
describe("лічильник виходу", () => {
  it("росте по ходу репліки, а наприкінці стає справжнім", async () => {
    // Повільно навмисно: живі знімки віддаються не частіше двох разів на
    // секунду, тож на миттєвій видачі проміжних знімків не буває взагалі.
    const { pi } = await fake(
      [ai.fauxAssistantMessage([ai.fauxText("Досить довгий текст, щоб оцінка встигла набігти ".repeat(6))])],
      40,
    );

    const live: ModelProgress[] = [];
    const res = await piEngine(pi, NO_RETRY).run(
      PROFILE,
      spec({ onProgress: (snapshot) => live.push(snapshot) }),
    );

    // Лічильник іде тільки вгору — оцінка не стрибає назад між знімками.
    const counts = live.map((l) => l.usage.output);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(counts.at(-1)).toBeGreaterThan(0);

    /*
     * Головне тут — саме це. Оцінка по дельтах і підтверджене число легко
     * складаються: спершу нарахували репліку по шматочках, потім додали до тієї
     * ж суми справжнє. Наприкінці має лишитись рівно те, що сказав провайдер.
     */
    expect(live.at(-1)?.usage.output).toBe(res.usage.output);
  });
});
