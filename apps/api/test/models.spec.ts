import { describe, expect, it } from "vitest";
import { modelFits, type Ability, type ModelInfo } from "@ycb/contracts";
import { engineOf, needsConfirm, sortModels } from "../src/contexts/assistant/domain/model-choice";
import { explainProviderError } from "../src/contexts/assistant/domain/provider-error";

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
  ...patch,
});

describe("рушій за провайдером", () => {
  it("Claude ходить лише власним CLI", () => {
    expect(engineOf("anthropic")).toBe("cli");
  });

  it("решта — через pi", () => {
    expect(engineOf("openrouter")).toBe("pi");
    expect(engineOf("groq")).toBe("pi");
  });
});

describe("коли питати дозволу", () => {
  it("платна модель OpenRouter — питаємо", () => {
    expect(needsConfirm({ provider: "openrouter", free: false })).toBe(true);
  });

  it("безкоштовна — ні", () => {
    expect(needsConfirm({ provider: "openrouter", free: true })).toBe(false);
  });

  it("підписка Claude — ні: вона вже оплачена", () => {
    expect(needsConfirm({ provider: "anthropic", free: false })).toBe(false);
  });

  /*
   * Groq має ціну в каталозі, але безкоштовний тариф акаунта в API не видно.
   * Рішення прийняте свідомо: питання, на яке завжди відповідають «так»,
   * перестають читати — і тоді воно не захищає ні від чого.
   */
  it("Groq — ні, бо тариф акаунта безкоштовний", () => {
    expect(needsConfirm({ provider: "groq", free: false })).toBe(false);
  });
});

describe("чи годиться модель для задачі", () => {
  const cases: [string, ModelInfo, Ability, string | null][] = [
    ["текст може будь-хто", model({}), "text", null],
    ["без картинок — не суддя мініатюр", model({ vision: false }), "vision", "не приймає картинки"],
    ["з картинками — суддя", model({ vision: true }), "vision", null],
    ["мале вікно — не агент", model({ contextK: 32 }), "agent", "замале вікно контексту для роботи з файлами"],
    ["велике вікно — агент", model({ contextK: 256 }), "agent", null],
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
    const list = sortModels([
      model({ id: "paid-cheap", free: false, price: { input: 1, output: 2, cacheRead: 0 } }),
      model({ id: "claude", provider: "anthropic", free: false, power: 3, price: { input: 5, output: 25, cacheRead: 0 } }),
      model({ id: "free-b", free: true }),
      model({ id: "paid-dear", free: false, price: { input: 9, output: 9, cacheRead: 0 } }),
      model({ id: "free-a", free: true }),
    ]);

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
    const fault = explainProviderError(SHARED_POOL_429);
    expect(fault.sharedPool).toBe(true);
    expect(fault.text).toContain("ModelRun");
    expect(fault.text).toContain("не наша квота");
  });

  it("наша вичерпана квота — не спільний пул", () => {
    const fault = explainProviderError('429: {"message":"quota exceeded for free models today"}');
    expect(fault.sharedPool).toBe(false);
  });

  /*
   * Раніше журнал різав рядок по двохстах символах, і обріз припадав рівно на
   * середину пояснення: людина бачила початок JSON і жодної причини.
   */
  it("з відмови дістається речення постачальника, а не початок JSON", () => {
    const fault = explainProviderError(
      '400: {"message":"Provider returned error","metadata":{"raw":"Context length exceeded","provider_name":"Groq"}}',
    );
    expect(fault.text).toBe("Context length exceeded");
  });

  it("відмова без JSON переказується як є", () => {
    expect(explainProviderError("fetch failed").text).toBe("fetch failed");
  });
});
