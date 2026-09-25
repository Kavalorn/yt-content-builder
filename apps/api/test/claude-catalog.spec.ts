import { describe, expect, it } from "vitest";
import { modelFits, type ModelInfo } from "@ycb/contracts";
import { ModelCatalog } from "../src/contexts/assistant/domain/catalog/model-catalog";
import { ClaudeFamily } from "../src/contexts/assistant/domain/claude-code/claude-family";
import { ClaudeRegistryScanner, type ClaudeRegistry } from "../src/contexts/assistant/domain/claude-code/claude-registry";
import { ClaudeSubscriptionCatalog } from "../src/contexts/assistant/domain/claude-code/claude-subscription-catalog";
import type { CliModels } from "../src/contexts/assistant/domain/claude-code/cli-models";
import { CliVersion } from "../src/contexts/assistant/domain/claude-code/cli-version";

const catalogOf = (cli: CliModels, registry: ClaudeRegistry | null, version: string | null) =>
  new ClaudeSubscriptionCatalog(cli, registry, version).models();
const wantedUpdate = (cli: CliModels, version: string | null) =>
  new ClaudeSubscriptionCatalog(cli, null, version).wantedUpdate();
const isStale = (cli: CliModels, version: string | null) => new ClaudeSubscriptionCatalog(cli, null, version).isStale();
const sorted = (models: ModelInfo[]) => ModelCatalog.sorted(models).list();

/**
 * Моделі підписки — з відповіді самого Claude Code.
 *
 * Зразки нижче зняті з живого CLI 2.1.270 на акаунті Claude Pro 23 вересня
 * 2026: рукостискання `initialize` і шматок реєстру моделей із його
 * виконуваного файлу. Саме в той день вийшла Opus 5.5, якої цей CLI ще не знав.
 */

const INIT: CliModels = {
  plan: "Claude Pro",
  models: [
    {
      value: "default",
      resolvedModel: "claude-sonnet-5",
      displayName: "Default (recommended)",
      description: "Sonnet 5 · Efficient for routine tasks",
      supportsEffort: true,
      supportedEffortLevels: ["low", "medium", "high", "xhigh", "max"],
    },
    {
      value: "sonnet",
      resolvedModel: "claude-sonnet-5",
      displayName: "Sonnet",
      description: "Sonnet 5 · Efficient for routine tasks",
      supportsEffort: true,
      supportedEffortLevels: ["low", "medium", "high", "xhigh", "max"],
    },
    {
      value: "claude-fable-5-1[1m]",
      resolvedModel: "claude-fable-5-1",
      displayName: "Fable",
      description: "Fable 5.1 · Most capable for your hardest and longest-running tasks · Requires usage credits",
      supportsEffort: true,
      supportedEffortLevels: ["low", "medium", "high", "xhigh", "max"],
    },
    {
      value: "opus",
      resolvedModel: "claude-opus-5",
      displayName: "Opus",
      description: "Opus 5 · Best for everyday, complex tasks · ~2× usage vs Sonnet",
      supportsEffort: true,
      supportedEffortLevels: ["low", "medium", "high", "xhigh", "max"],
    },
    {
      value: "haiku",
      resolvedModel: "claude-haiku-4-5-20251001",
      displayName: "Haiku",
      description: "Haiku 4.5 · Fastest for quick answers",
    },
  ],
  unavailable: [
    {
      value: "cc-update-required-1",
      resolvedModel: "cc-update-required-1",
      displayName: "Opus 5.5 (disabled)",
      description: "Update to 2.1.280+ to use Opus 5.5",
      supportsEffort: true,
      supportedEffortLevels: ["low", "medium", "high", "xhigh", "max"],
      disabled: true,
    },
  ],
};

/** Шматок виконуваного файлу: мініфікований JS між двійковим сміттям. */
const BINARY_TEXT =
  "\u0000ÿ garbage " +
  '{id:"claude-haiku-4-5",family:"haiku",display_name:"Haiku 4.5",knowledge_cutoff:"February 2025",provider_ids:{first_party:"claude-haiku-4-5-20251001",bedrock:"us.anthropic.claude-haiku-4-5-20251001-v1:0"},context:{window:200000,supports_1m_suffix:!0},max_output_tokens:{default:32000,upper:64000},pricing:"haiku_45",capabilities:["context_management"]}' +
  ",\u0003" +
  '{id:"claude-sonnet-5",family:"sonnet",display_name:"Sonnet 5",knowledge_cutoff:"May 2026",provider_ids:{first_party:"claude-sonnet-5",bedrock:"us.anthropic.claude-sonnet-5"},context:{window:1e6,native_1m:!0},max_output_tokens:{default:64000,upper:128000},pricing:"tier_2_10",capabilities:["effort"]}' +
  '{id:"claude-opus-5",family:"opus",display_name:"Opus 5",provider_ids:{first_party:"claude-opus-5"},context:{window:1e6},pricing:"tier_5_25",capabilities:[]}' +
  '{id:"claude-fable-5-1",family:"fable",display_name:"Fable 5.1",provider_ids:{first_party:"claude-fable-5-1"},context:{window:1e6},pricing:"tier_10_50_cache_read_0_25",capabilities:[]}' +
  " junk ers:{tiers:{tier_2_10:{input:2,output:10,cache_write_5m:2.5,cache_write_1h:4,cache_read:0.2,web_search:0.01}," +
  "tier_5_25:{input:5,output:25,cache_write_5m:6.25,cache_write_1h:10,cache_read:0.5,web_search:0.01}," +
  "tier_10_50_cache_read_0_25:{input:10,output:50,cache_write_5m:12.5,cache_write_1h:20,cache_read:0.25,web_search:0.01}," +
  "haiku_45:{input:1,output:5,cache_write_5m:1.25,cache_write_1h:2,cache_read:0.1,web_search:0.01}}}";

function registry(): ClaudeRegistry {
  const into = ClaudeRegistryScanner.empty();
  ClaudeRegistryScanner.scan(BINARY_TEXT, into);
  return into;
}

describe("реєстр усередині виконуваного файлу", () => {
  it("знаходить моделі з назвою, тарифом, вікном і id для Anthropic", () => {
    const reg = registry();
    expect(reg.models.map((m) => m.id)).toEqual([
      "claude-haiku-4-5",
      "claude-sonnet-5",
      "claude-opus-5",
      "claude-fable-5-1",
    ]);
    const haiku = reg.models[0]!;
    expect(haiku).toMatchObject({
      name: "Haiku 4.5",
      firstParty: "claude-haiku-4-5-20251001",
      pricing: "haiku_45",
      window: 200_000,
    });
    expect(reg.models[1]!.window).toBe(1_000_000);
  });

  it("розшифровує тарифи в долари за мільйон", () => {
    expect(registry().tiers).toEqual({
      tier_2_10: { input: 2, output: 10, cacheRead: 0.2 },
      tier_5_25: { input: 5, output: 25, cacheRead: 0.5 },
      tier_10_50_cache_read_0_25: { input: 10, output: 50, cacheRead: 0.25 },
      haiku_45: { input: 1, output: 5, cacheRead: 0.1 },
    });
  });

  it("об'єкт, розрізаний краєм шматка, не ламає розбір — його дочитає наступний", () => {
    const into = ClaudeRegistryScanner.empty();
    const cut = BINARY_TEXT.indexOf('{id:"claude-sonnet-5"') + 40;
    ClaudeRegistryScanner.scan(BINARY_TEXT.slice(0, cut), into);
    expect(into.models.map((m) => m.id)).toEqual(["claude-haiku-4-5"]);
    // Наступний шматок починається з перекриттям — і повторів не дає.
    ClaudeRegistryScanner.scan(BINARY_TEXT.slice(0), into);
    expect(into.models.map((m) => m.id)).toEqual([
      "claude-haiku-4-5",
      "claude-sonnet-5",
      "claude-opus-5",
      "claude-fable-5-1",
    ]);
  });
});

describe("каталог підписки з відповіді CLI", () => {
  const models = catalogOf(INIT, registry(), "2.1.270");
  const byId = (id: string) => models.find((m) => m.id === id)!;

  it("бере все, що пропонує CLI, крім `default` — він лише вказує на Sonnet", () => {
    expect(models.map((m) => m.id)).toEqual([
      "sonnet",
      "claude-fable-5-1[1m]",
      "opus",
      "haiku",
      "cc-update-required-1",
    ]);
  });

  it("у списку свіжіші версії сімейства вище", () => {
    const opusFamily = sorted(
      catalogOf(
        {
          plan: null,
          models: ["claude-opus-4-6", "claude-opus-5", "claude-opus-4-8"].map((id) => ({
            value: id,
            resolvedModel: id,
            description: "",
          })),
          unavailable: [],
        },
        null,
        null,
      ),
    );
    expect(opusFamily.map((m) => m.title)).toEqual(["Opus 5", "Opus 4.8", "Opus 4.6"]);
  });

  it("назви — з версією, як у реєстрі, а не голе «Opus»", () => {
    expect(models.map((m) => m.title)).toEqual(["Sonnet 5", "Fable 5.1", "Opus 5", "Haiku 4.5", "Opus 5.5"]);
  });

  it("у що розгортається псевдонім — словами CLI, щоб це було видно в панелі", () => {
    expect(byId("opus").resolved).toBe("claude-opus-5");
    expect(byId("haiku").resolved).toBe("claude-haiku-4-5-20251001");
    // У недоступної «розгортання» — службова мітка, а не модель: його не показуємо.
    expect(byId("cc-update-required-1").resolved).toBeUndefined();
  });

  it("ціни й вікна — з реєстру: Sonnet 5 дешевший за Sonnet 4 і тримає мільйон", () => {
    expect(byId("sonnet").price).toEqual({ input: 2, output: 10, cacheRead: 0.2 });
    expect(byId("sonnet").contextK).toBe(1000);
    expect(byId("haiku").price).toEqual({ input: 1, output: 5, cacheRead: 0.1 });
    expect(byId("haiku").contextK).toBe(200);
    expect(byId("claude-fable-5-1[1m]").contextK).toBe(1000);
  });

  it("модель поза підпискою ставиться лише з підтвердженням і каже про гроші", () => {
    const fable = byId("claude-fable-5-1[1m]");
    expect(fable.credits).toBe(true);
    expect(fable.confirm).toBe(true);
    expect(fable.purpose).toContain("usage credits");
    expect(byId("opus").confirm).toBe(false);
    expect(byId("sonnet").confirm).toBe(false);
  });

  it("підказка CLI про вагу для ліміту переходить у призначення", () => {
    expect(byId("opus").purpose).toContain("≈2× ліміту проти Sonnet");
  });

  it("глибини — ті, що модель приймає; у Haiku їх немає зовсім", () => {
    expect(byId("opus").efforts).toEqual(["low", "medium", "high", "xhigh", "max"]);
    expect(byId("haiku").efforts).toEqual([]);
  });

  it("вийшла, але цьому CLI недоступна — у списку з причиною, і взяти її не можна", () => {
    const next = byId("cc-update-required-1");
    expect(next.unavailable).toBe("потрібен Claude Code 2.1.280+, зараз 2.1.270");
    expect(modelFits(next, "text")).toBe(next.unavailable);
    expect(sorted(models).at(-1)!.id).toBe("cc-update-required-1");
  });

  it("без реєстру список однаково приходить — ціни й вікна за сімейством", () => {
    const bare = catalogOf(INIT, null, "2.1.270");
    expect(bare.map((m) => m.id)).toEqual(models.map((m) => m.id));
    expect(bare.find((m) => m.id === "opus")!.price).toEqual({ input: 5, output: 25, cacheRead: 0.5 });
    expect(bare.find((m) => m.id === "haiku")!.title).toBe("Haiku 4.5");
  });

  it("нове сімейство, про яке CLI не сказав ні слова про гроші, — теж під питання", () => {
    const fresh = catalogOf(
      {
        plan: "Claude Pro",
        models: [{ value: "claude-poem-1", resolvedModel: "claude-poem-1", displayName: "Poem 1", description: "Poem 1 · Writes verse" }],
        unavailable: [],
      },
      null,
      null,
    );
    expect(fresh[0]).toMatchObject({ title: "Poem 1", confirm: true, credits: true, rank: "нова" });
    // Ціни ніхто не назвав — вона невідома, а не нульова.
    expect(fresh[0]!.price.input).toBeLessThan(0);
  });
});

describe("коли Claude Code пора оновити", () => {
  it("версії порівнюються числами, а не рядками", () => {
    expect(CliVersion.isOlder("2.1.270", "2.1.280")).toBe(true);
    expect(CliVersion.isOlder("2.1.280", "2.1.280")).toBe(false);
    expect(CliVersion.isOlder("2.1.1000", "2.1.280")).toBe(false);
    expect(CliVersion.isOlder("2.1.9", "2.1.10")).toBe(true);
  });

  it("чекає Opus 5.5 — треба 2.1.280; після оновлення — вже ні", () => {
    expect(wantedUpdate(INIT, "2.1.270")).toBe("2.1.280");
    expect(wantedUpdate(INIT, "2.1.280")).toBeNull();
    expect(wantedUpdate({ ...INIT, unavailable: [] }, "2.1.270")).toBeNull();
  });

  it("«оновіться до 2.1.280», сказане версією 2.1.280, — застаріла відповідь, а не причина оновлюватись", () => {
    expect(isStale(INIT, "2.1.280")).toBe(true);
    expect(isStale(INIT, "2.1.270")).toBe(false);
    expect(wantedUpdate(INIT, "2.1.280")).toBeNull();
    expect(catalogOf(INIT, null, "2.1.280").at(-1)!.unavailable).toContain("ще не підхопив");
  });

  it("змішана відповідь: `opus` уже Opus 5.5, а поруч хвіст «оновіться» — хвіст відкидається", () => {
    // Знято з CLI 2.1.280 24 вересня: налаштування акаунта ще не підтягнулись.
    const mixed: CliModels = {
      ...INIT,
      models: INIT.models.map((m) =>
        m.value === "opus" || m.value === "default"
          ? { ...m, resolvedModel: "claude-opus-5-5", description: "Opus 5.5 · Best for everyday, complex tasks" }
          : m,
      ),
    };
    const models = catalogOf(mixed, null, "2.1.280");
    expect(models.find((m) => m.id === "opus")!.title).toBe("Opus 5.5");
    expect(models.filter((m) => m.unavailable)).toEqual([]);
    // `default` тут вказує на те саме, що й `opus`, — окремим рядком не йде.
    expect(models.map((m) => m.id)).not.toContain("default");
  });

  it("причина без версії — словами CLI", () => {
    expect(ClaudeSubscriptionCatalog.blockedReason({ value: "x", description: "Not available on your plan" }, "2.1.270")).toBe(
      "Not available on your plan",
    );
  });
});

describe("назви й сімейства з id", () => {
  it("розбирає id будь-якого вигляду", () => {
    expect(ClaudeFamily.titleFromId("claude-opus-5-5")).toBe("Opus 5.5");
    expect(ClaudeFamily.titleFromId("claude-haiku-4-5-20251001")).toBe("Haiku 4.5");
    expect(ClaudeFamily.titleFromId("claude-3-5-haiku")).toBe("Haiku 3.5");
    expect(ClaudeFamily.titleFromId("claude-fable-5-1[1m]")).toBe("Fable 5.1");
    expect(ClaudeFamily.of("claude-3-7-sonnet")).toBe("sonnet");
    expect(ClaudeFamily.of("Opus 5.5")).toBe("opus");
  });
});
