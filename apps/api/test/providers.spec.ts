import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ProfilesPayload, ProviderState } from "@ycb/contracts";
import { startApi, type Api } from "./harness";

/**
 * Ключі провайдерів і типовий вибір моделі — з панелі.
 *
 * Дві перевірки, які варто мати автоматичними, бо обидві про наслідки, а не про
 * зручність. Ключ, що поїхав назад у відповідь, — це ключ, який лежить у
 * кеші браузера й у журналі проксі. А типовий вибір, записаний без перевірки, —
 * це задача, яка впаде через годину після створення.
 *
 * Провайдера тут немає: `fetch` підмінений. Перевіряти чужий сервіс — не наша
 * робота, а от те, що ми робимо з його відповіддю, — наша.
 */

let api: Api;
let catalog: ProfilesPayload["models"];

const KEY = "sk-or-v1-0123456789abcdef0123456789abcdef";

const providers = async (): Promise<ProviderState[]> =>
  ((await api.ask("/api/settings")).body as { providers: ProviderState[] }).providers;

const state = async (id: string): Promise<ProviderState> => {
  const row = (await providers()).find((p) => p.id === id);
  if (!row) throw new Error(`немає провайдера ${id}`);
  return row;
};

/**
 * Підміна лише для чужих хостів.
 *
 * Перехоплювати `fetch` цілком не можна: ним же харнес стукає в наш сервер.
 * Тому все, що не до провайдера, іде справжнім шляхом.
 */
const PROVIDER_HOSTS = ["openrouter.ai", "api.groq.com"];

function providerAnswers(answer: () => Promise<Response>) {
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (PROVIDER_HOSTS.some((host) => url.includes(host))) return answer();
    return real(input as never, init);
  });
}

/** Відповідь OpenRouter на запит про ключ — рівно ті поля, які ми читаємо. */
const answers = (status: number, body: unknown = {}) =>
  providerAnswers(async () =>
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }),
  );

beforeAll(async () => {
  api = await startApi();
  catalog = ((await api.ask("/api/defaults")).body as ProfilesPayload).models;
}, 60_000);

afterEach(async () => {
  vi.restoreAllMocks();
  await api.send("PATCH", "/api/settings/providers", { provider: "openrouter", remove: true });
  await api.send("PATCH", "/api/defaults/profiles", { reset: true });
});

afterAll(async () => {
  await api?.close();
});

describe("ключ провайдера", () => {
  it("зберігається, а назад іде лише маска", async () => {
    answers(200, {
      data: { is_free_tier: true, free_model_daily_requests: { limit: 50, used: 7, remaining: 43 } },
    });

    const { status, body } = await api.send("PATCH", "/api/settings/providers", {
      provider: "openrouter",
      key: KEY,
    });

    expect(status).toBe(200);
    const said = JSON.stringify(body);
    // Головне в цій перевірці — саме це: цілого ключа у відповіді немає.
    expect(said).not.toContain(KEY);
    expect(said).toContain("43");

    const openrouter = await state("openrouter");
    expect(openrouter.ready).toBe(true);
    expect(openrouter.key).toMatch(/^sk-or-…cdef$/);
    expect(openrouter.needsKey).toBe(true);
  });

  it("провайдер не впізнав ключ — не зберігаємо", async () => {
    answers(401, { error: { message: "No auth credentials found" } });

    const { status, body } = await api.send("PATCH", "/api/settings/providers", {
      provider: "openrouter",
      key: "не-ключ",
    });

    expect(status).toBe(400);
    expect(String((body as { error: string }).error)).toContain("не прийнято");
    expect((await state("openrouter")).ready).toBe(false);
  });

  /*
   * Мережа могла відвалитись на секунду — це не привід викидати щойно
   * вставлений ключ. Різниця між «провайдер сказав ні» і «не додзвонились»
   * видно з відповіді.
   */
  it("не додзвонились — ключ усе одно збережено, але сказано про це", async () => {
    providerAnswers(async () => {
      throw new Error("fetch failed");
    });

    const { status, body } = await api.send("PATCH", "/api/settings/providers", {
      provider: "openrouter",
      key: KEY,
    });

    expect(status).toBe(200);
    expect(String((body as { note: string }).note)).toContain("не вдалося перевірити");
    expect((await state("openrouter")).ready).toBe(true);
  });

  it("ключ прибирається", async () => {
    answers(200, { data: { is_free_tier: true } });
    await api.send("PATCH", "/api/settings/providers", { provider: "openrouter", key: KEY });
    expect((await state("openrouter")).ready).toBe(true);

    const { status } = await api.send("PATCH", "/api/settings/providers", {
      provider: "openrouter",
      remove: true,
    });
    expect(status).toBe(200);
    const after = await state("openrouter");
    expect(after.ready).toBe(false);
    expect(after.key).toBeNull();
  });

  /*
   * Знайдено живою перевіркою: вставлений з кирилицею «ключ» валив сам запит
   * до провайдера — заголовок HTTP таких символів не тримає. Виглядало це як
   * «не додзвонились», тобто як привід зберегти, і непрацездатний ключ лягав
   * у файл.
   */
  it("ключ із символами, яких у заголовку не буває, не зберігається", async () => {
    let asked = false;
    providerAnswers(async () => {
      asked = true;
      return new Response("{}", { status: 200 });
    });

    const { status, body } = await api.send("PATCH", "/api/settings/providers", {
      provider: "openrouter",
      key: "sk-or-v1-кирилиця",
    });

    expect(status).toBe(400);
    expect(String((body as { error: string }).error)).toContain("не прийнято");
    // До провайдера з таким ключем навіть не йдемо: його нема в чому послати.
    expect(asked).toBe(false);
    expect((await state("openrouter")).ready).toBe(false);
  });

  it("підписці Claude ключ не заводиться", async () => {
    const { status, body } = await api.send("PATCH", "/api/settings/providers", {
      provider: "anthropic",
      key: KEY,
    });
    expect(status).toBe(400);
    expect(String((body as { error: string }).error)).toContain("підписці");
    expect((await state("anthropic")).needsKey).toBe(false);
  });
});

describe("типовий вибір моделі", () => {
  const free = () => {
    const model = catalog.find((m) => m.free && m.vision && m.provider === "openrouter");
    if (!model) throw new Error("у каталозі немає безкоштовної моделі з картинками");
    return model;
  };

  it("записується й стає типовим для нових задач", async () => {
    const model = free();
    const { status } = await api.send("PATCH", "/api/defaults/profiles", {
      thumb: { provider: model.provider, model: model.id },
    });
    expect(status).toBe(200);

    const defaults = (await api.ask("/api/defaults")).body as ProfilesPayload;
    expect(defaults.profiles.thumb).toMatchObject({ provider: model.provider, model: model.id });

    // І головне: нова задача заводиться вже з ним, без жодного слова у формі.
    const created = await api.send("POST", "/api/jobs", { title: "з типовим вибором", targetSec: 60 });
    const id = (created.body as { job: { id: string } }).job.id;
    const job = (await api.ask(`/api/jobs/${id}/profiles`)).body as ProfilesPayload;
    expect(job.profiles.thumb).toMatchObject({ provider: model.provider, model: model.id });
    // Вибір узятий із налаштувань, а не перекритий у самій задачі.
    expect(job.profiles.thumb?.overridden).toBe(false);
  });

  it("платна модель і тут вимагає підтвердження", async () => {
    const paid = catalog.find((m) => m.confirm);
    if (!paid) throw new Error("у каталозі немає платної моделі");

    const { status } = await api.send("PATCH", "/api/defaults/profiles", {
      publish: { provider: paid.provider, model: paid.id },
    });
    expect(status).toBe(409);

    const ok = await api.send("PATCH", "/api/defaults/profiles", {
      publish: { provider: paid.provider, model: paid.id },
      confirmPaid: true,
    });
    expect(ok.status).toBe(200);
  });

  it("непридатна модель не стає типовою", async () => {
    const blind = catalog.find((m) => m.free && !m.vision);
    if (!blind) throw new Error("у каталозі немає моделі без картинок");

    const { status, body } = await api.send("PATCH", "/api/defaults/profiles", {
      thumb: { provider: blind.provider, model: blind.id },
    });
    expect(status).toBe(400);
    expect(String((body as { error: string }).error)).toContain("не приймає картинки");
  });

  /*
   * Очікуване береться з самого `config.json`, а не вписане іменем моделі.
   * Перевіряється тут шлях скидання, а не те, яка модель зараз типова: вписана
   * іменем, ця перевірка падала б щоразу, коли типовий вибір міняють, — і
   * падала б там, де нічого не зламалось.
   */
  it("скидання повертає до конфігу", async () => {
    const config = JSON.parse(
      readFileSync(path.resolve(import.meta.dirname, "..", "..", "..", "config.json"), "utf8"),
    ) as { assistant?: { defaults?: Record<string, { provider?: string; model?: string }> } };
    const want = config.assistant?.defaults?.thumb;
    if (!want?.model) throw new Error("у config.json немає типового вибору для мініатюри");

    const model = free();
    await api.send("PATCH", "/api/defaults/profiles", {
      thumb: { provider: model.provider, model: model.id },
    });

    const { body } = await api.send("PATCH", "/api/defaults/profiles", { reset: true });
    const defaults = body as ProfilesPayload;
    expect(defaults.profiles.thumb).toMatchObject({
      provider: want.provider ?? "anthropic",
      model: want.model,
    });
  });
});
