import type { ModelInfo, ProviderId } from "@ycb/contracts";
import { importEsm } from "../../../../platform/esm";
import { needsConfirm } from "../../domain/model-choice";

/**
 * Завантаження pi й каталог його моделей.
 *
 * Пакети pi — ESM, сервер — CommonJS, тому імпорт іде через `platform/esm.ts`
 * і лише один раз: колекція провайдерів збирається на першому зверненні й далі
 * живе разом із процесом.
 *
 * Каталог у pi статичний — він зібраний у пакет на момент його випуску. Це не
 * недолік, а те, що нам і потрібно: список моделей, який не залежить від того,
 * чи відповідає зараз чужий сайт, і не змінюється посеред прогону.
 */

type Ai = typeof import("@earendil-works/pi-ai");
type AgentCore = typeof import("@earendil-works/pi-agent-core");

export type Pi = {
  ai: Ai;
  core: AgentCore;
  models: ReturnType<Ai["createModels"]>;
};

/** Провайдери, які ходять через pi. Claude сюди не входить — він по підписці. */
export const PI_PROVIDERS: ProviderId[] = ["openrouter", "groq"];

let loading: Promise<Pi> | null = null;

export function pi(): Promise<Pi> {
  loading ??= (async () => {
    const [ai, core, openrouter, groq] = await Promise.all([
      importEsm<Ai>("@earendil-works/pi-ai"),
      importEsm<AgentCore>("@earendil-works/pi-agent-core"),
      importEsm<typeof import("@earendil-works/pi-ai/providers/openrouter")>(
        "@earendil-works/pi-ai/providers/openrouter",
      ),
      importEsm<typeof import("@earendil-works/pi-ai/providers/groq")>(
        "@earendil-works/pi-ai/providers/groq",
      ),
    ]);

    const models = ai.createModels();
    models.setProvider(openrouter.openrouterProvider());
    models.setProvider(groq.groqProvider());
    return { ai, core, models };
  })();
  return loading;
}

type PiModel = {
  id: string;
  name: string;
  input: readonly string[];
  reasoning: boolean;
  contextWindow: number;
  cost: { input: number; output: number; cacheRead: number };
};

/**
 * Маршрутизатори OpenRouter — не моделі, і ціни в них немає.
 *
 * `auto` у каталозі коштує нуль, `auto-beta` — мінус мільйон: обидва числа
 * означають «залежить від того, куди поїде запит». У списку безкоштовних таке
 * було б пасткою, яка витрачає гроші, а в списку платних — ціною, якої не
 * існує. Тому їх тут немає взагалі: вибір моделі має бути вибором моделі.
 */
const isRouter = (id: string): boolean => id === "auto" || id.startsWith("openrouter/auto");

/** Від'ємна ціна в каталозі pi означає «невідома», а не знижку. */
const priced = (m: PiModel): boolean => m.cost.input >= 0 && m.cost.output >= 0;

function toInfo(provider: ProviderId, m: PiModel): ModelInfo {
  const free = m.cost.input === 0 && m.cost.output === 0;
  return {
    provider,
    id: m.id,
    title: m.name || m.id,
    // Сила чужої моделі нам невідома: у каталозі її ніхто не міряв, а вигадати
    // три поділки означало б збрехати впевненіше, ніж порожньо.
    power: 0,
    rank: free ? "безкоштовна" : "платна",
    purpose: "",
    price: { input: m.cost.input, output: m.cost.output, cacheRead: m.cost.cacheRead },
    contextK: Math.round(m.contextWindow / 1000),
    free,
    confirm: needsConfirm({ provider, free }),
    vision: m.input.includes("image"),
    reasoning: m.reasoning,
  };
}

let cached: ModelInfo[] | null = null;

/** Каталог усіх моделей, які вміє pi. */
export async function piCatalog(): Promise<ModelInfo[]> {
  if (cached) return cached;
  const { models } = await pi();
  const out: ModelInfo[] = [];
  for (const provider of PI_PROVIDERS) {
    for (const m of models.getModels(provider) as unknown as PiModel[]) {
      if (isRouter(m.id) || !priced(m)) continue;
      out.push(toInfo(provider, m));
    }
  }
  cached = out;
  return out;
}
