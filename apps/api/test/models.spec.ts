import { describe, expect, it } from "vitest";
import { modelFits, type Ability, type ModelInfo } from "@ycb/contracts";
import { ModelCatalog } from "../src/contexts/assistant/domain/catalog/model-catalog";
import { PaidModelPolicy } from "../src/contexts/assistant/domain/catalog/paid-model.policy";
import { ModelEngine } from "../src/contexts/assistant/domain/engine/model-engine";
import { ProviderFault } from "../src/contexts/assistant/domain/provider/provider-fault";
import { OpenRouterCatalogParser } from "../src/contexts/assistant/infrastructure/pi/openrouter-catalog.parser";

/**
 * Правила вибору моделі.
 *
 * Чотири рядки коду, які вирішують дві неприємні речі: чи спитають дозволу
 * перед витратою грошей і чи піде крок на моделі, яка потрібного не вміє.
 * Помилка в жодному з них не падає — вона або мовчки витрачає, або мовчки
 * псує роботу через годину після вибору.
 */

const model = (patch: Partial<ModelInfo>): ModelInfo => ({
  provider: "openrouter",
  id: "test/model",
  title: "Test",
  power: 0,
  rank: "",
  purpose: "",
  price: { input: 0, output: 0, cacheRead: 0 },
  contextK: 256,
  free: true,
  confirm: false,
  vision: false,
  reasoning: true,
  tools: true,
  ...patch,
});

describe("рушій за провайдером", () => {
  it("Claude ходить лише власним CLI", () => {
    expect(ModelEngine.idFor("anthropic")).toBe("cli");
  });

  it("решта — через pi", () => {
    expect(ModelEngine.idFor("openrouter")).toBe("pi");
    expect(ModelEngine.idFor("groq")).toBe("pi");
  });
});

describe("коли питати дозволу", () => {
  it("платна модель OpenRouter — питаємо", () => {
    expect(PaidModelPolicy.needsConfirmation({ provider: "openrouter", free: false })).toBe(true);
  });

  it("безкоштовна — ні", () => {
    expect(PaidModelPolicy.needsConfirmation({ provider: "openrouter", free: true })).toBe(false);
  });

  it("підписка Claude — ні: вона вже оплачена", () => {
    expect(PaidModelPolicy.needsConfirmation({ provider: "anthropic", free: false })).toBe(false);
  });

  /*
   * Groq має ціну в каталозі, але безкоштовний тариф акаунта в API не видно.
   * Рішення прийняте свідомо: питання, на яке завжди відповідають «так»,
   * перестають читати — і тоді воно не захищає ні від чого.
   */
  it("Groq — ні, бо тариф акаунта безкоштовний", () => {
    expect(PaidModelPolicy.needsConfirmation({ provider: "groq", free: false })).toBe(false);
  });
});

describe("чи годиться модель для задачі", () => {
  const cases: [string, ModelInfo, Ability, string | null][] = [
    ["текст може будь-хто", model({}), "text", null],
    ["без картинок — не суддя мініатюр", model({ vision: false }), "vision", "не приймає картинки"],
    ["з картинками — суддя", model({ vision: true }), "vision", null],
    ["мале вікно — не агент", model({ contextK: 32 }), "agent", "замале вікно контексту для роботи з файлами"],
    ["велике вікно — агент", model({ contextK: 256 }), "agent", null],
    // Без інструментів крок сцен не впав би, а мовчки нічого не зробив: модель
    // розповіла б, що саме треба написати, і на тому скінчила.
    ["без інструментів — не агент", model({ tools: false }), "agent", "не вміє інструментів"],
    ["без інструментів текст можна", model({ tools: false }), "text", null],
    ["без інструментів картинки можна", model({ tools: false, vision: true }), "vision", null],
    // Невідоме вікно (нуль) не привід відмовляти: так підписані моделі
    // підписки, у яких контекст не рахується токенами каталогу.
    ["невідоме вікно не блокує", model({ contextK: 0 }), "agent", null],
  ];

  for (const [name, m, ability, expected] of cases) {
    it(name, () => {
      expect(modelFits(m, ability)).toBe(expected);
    });
  }
});

describe("порядок у списку", () => {
  it("безкоштовні першими, далі — за силою й ціною", () => {
    const list = ModelCatalog.sorted([
      model({ id: "paid-cheap", free: false, price: { input: 1, output: 2, cacheRead: 0 } }),
      model({ id: "claude", provider: "anthropic", free: false, power: 3, price: { input: 5, output: 25, cacheRead: 0 } }),
      model({ id: "free-b", free: true }),
      model({ id: "paid-dear", free: false, price: { input: 9, output: 9, cacheRead: 0 } }),
      model({ id: "free-a", free: true }),
    ]).list();

    expect(list.map((m) => m.id)).toEqual(["free-a", "free-b", "claude", "paid-cheap", "paid-dear"]);
  });
});

/*
 * Рядок відмови — не просто текст для журналу: за ним вирішується, чи
 * відступати перед наступною спробою. Зразок узятий із живої відмови
 * OpenRouter, а не вигаданий, бо саме його розбір і треба перевірити.
 */
const SHARED_POOL_429 =
  '429: {"message":"Provider returned error","code":429,"metadata":{"raw":"qwen/qwen3.8-27b:free is temporarily rate-limited upstream. Please retry shortly, or add your own key to accumulate your rate limits: https://openrouter.ai/settings/integrations","provider_name":"ModelRun","is_byok":false,"provider_error_code":"429","limit_source":"upstream_provider_shared_pool"}}';

describe("розбір відмови провайдера", () => {
  it("спільний пул упізнається, і видно, хто його тримає", () => {
    const fault = ProviderFault.explain(SHARED_POOL_429);
    expect(fault.sharedPool).toBe(true);
    expect(fault.text).toContain("ModelRun");
    expect(fault.text).toContain("не наша квота");
  });

  it("наша вичерпана квота — не спільний пул", () => {
    const fault = ProviderFault.explain('429: {"message":"quota exceeded for free models today"}');
    expect(fault.sharedPool).toBe(false);
  });

  /*
   * Раніше журнал різав рядок по двохстах символах, і обріз припадав рівно на
   * середину пояснення: людина бачила початок JSON і жодної причини.
   */
  it("з відмови дістається речення постачальника, а не початок JSON", () => {
    const fault = ProviderFault.explain(
      '400: {"message":"Provider returned error","metadata":{"raw":"Context length exceeded","provider_name":"Groq"}}',
    );
    expect(fault.text).toBe("Context length exceeded");
  });

  it("відмова без JSON переказується як є", () => {
    expect(ProviderFault.explain("fetch failed").text).toBe("fetch failed");
  });
});

/*
 * Живий каталог OpenRouter.
 *
 * Зразки — з живої відповіді `GET /api/v1/models`, а не вигадані: тут чужий
 * JSON стає нашими числами, і помилка в перерахунку ціни не падає, а тихо
 * записує модель у безкоштовні. Саме так `openrouter/fusion` — нарада восьми
 * моделей ціною в п'ять звичайних відповідей — стояв у списку зеленим.
 */
describe("живий каталог OpenRouter", () => {
  const catalog = (...rows: unknown[]) => OpenRouterCatalogParser.parse({ data: rows });

  const row = (patch: Record<string, unknown>) => ({
    id: "vendor/model",
    name: "Vendor: Model",
    context_length: 262144,
    top_provider: { max_completion_tokens: 235929 },
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text"] },
    supported_parameters: ["tools", "reasoning"],
    ...patch,
  });

  it("ціна за токен стає ціною за мільйон", () => {
    const [m] = catalog(
      row({ pricing: { prompt: "0.0000006496", completion: "0.0000020416", input_cache_read: "0.00000012064" } }),
    );
    expect(m?.cost.input).toBeCloseTo(0.6496, 6);
    expect(m?.cost.output).toBeCloseTo(2.0416, 6);
    expect(m?.cost.cacheRead).toBeCloseTo(0.12064, 6);
  });

  it("безкоштовна лишається нулем з обох боків", () => {
    const [m] = catalog(row({ pricing: { prompt: "0", completion: "0" } }));
    expect(m?.cost).toMatchObject({ input: 0, output: 0, cacheRead: 0 });
  });

  /*
   * `-1` в OpenRouter означає «залежить від того, куди поїде запит». Саме за
   * цією ознакою маршрутизатори випадають зі списку, тож від'ємне має лишитись
   * від'ємним, а не перетворитись на нуль дорогою.
   */
  it("невідома ціна лишається від'ємною", () => {
    const [m] = catalog(row({ id: "openrouter/fusion", pricing: { prompt: "-1", completion: "-1" } }));
    expect(m?.cost.input).toBeLessThan(0);
    expect(m?.cost.output).toBeLessThan(0);
  });

  it("ціни немає взагалі — теж невідома, а не безкоштовна", () => {
    const [m] = catalog(row({ pricing: undefined }));
    expect(m?.cost.input).toBeLessThan(0);
  });

  it("інструменти беруться з переліку параметрів", () => {
    expect(catalog(row({ supported_parameters: ["tools"] }))[0]?.tools).toBe(true);
    expect(catalog(row({ supported_parameters: ["max_tokens"] }))[0]?.tools).toBe(false);
  });

  it("вхід звужується до того, що вміє pi", () => {
    const [m] = catalog(row({ architecture: { input_modalities: ["text", "image", "video"] } }));
    expect(m?.input).toEqual(["text", "image"]);
  });

  it("текст на вході є завжди", () => {
    expect(catalog(row({ architecture: null }))[0]?.input).toEqual(["text"]);
  });

  it("без вікна контексту рядок не береться: рахувати з нього нічого", () => {
    expect(catalog(row({ context_length: 0 })).length).toBe(0);
    expect(catalog(row({ id: "" })).length).toBe(0);
  });

  it("мовчазний постачальник не лишає модель без стелі відповіді", () => {
    const [m] = catalog(row({ context_length: 200000, top_provider: null }));
    expect(m?.maxTokens).toBeGreaterThan(0);
    expect(m?.maxTokens).toBeLessThanOrEqual(200000);
  });

  /*
   * Глибина міркування, яку панель показує повзунком, мусить бути тією, яку
   * модель справді приймає. Для моделей зі знімка pi карта вже є; будується
   * вона тут лише для нових — і взята з чужого зразка обіцяла б рівні, на яких
   * запит просто відхилять.
   */
  describe("глибини міркування", () => {
    const thinking = (reasoning: unknown) => catalog(row({ reasoning }))[0]?.thinking;

    it("береться те, що модель перелічила, решта — недоступна", () => {
      expect(thinking({ mandatory: false, supported_efforts: ["xhigh", "high"] })).toEqual({
        off: "none",
        minimal: null,
        low: null,
        medium: null,
        high: "high",
        xhigh: "xhigh",
        max: null,
      });
    });

    it("модель, яка міркує завжди, не вміє вимкнутись", () => {
      expect(thinking({ mandatory: true, supported_efforts: ["low"] })?.off).toBe(null);
      expect(thinking({ mandatory: false, supported_efforts: ["low"] })?.off).toBe("none");
    });

    it("мовчить про глибини — карти немає, вирішує постачальник", () => {
      expect(thinking({ mandatory: false, default_enabled: true })).toBeUndefined();
      expect(thinking(undefined)).toBeUndefined();
    });

    it("міркує завжди й мовчить про глибини — відомо лише, що вимкнути не можна", () => {
      expect(thinking({ mandatory: true })).toEqual({ off: null });
    });
  });

  it("чужа відповідь не тієї форми — порожній список, а не виняток", () => {
    expect(OpenRouterCatalogParser.parse(null)).toEqual([]);
    expect(OpenRouterCatalogParser.parse({ data: "не масив" })).toEqual([]);
    expect(OpenRouterCatalogParser.parse({})).toEqual([]);
  });
});
