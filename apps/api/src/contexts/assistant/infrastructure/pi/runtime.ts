import type { ModelInfo, ProviderId } from "@ycb/contracts";
import { importEsm } from "../../../../platform/esm";
import { needsConfirm } from "../../domain/model-choice";
import { liveOpenRouter, type LiveModel } from "./openrouter-live";

/**
 * Завантаження pi й каталог його моделей.
 *
 * Пакети pi — ESM, сервер — CommonJS, тому імпорт іде через `platform/esm.ts`
 * і лише один раз: колекція провайдерів збирається на першому зверненні й далі
 * живе разом із процесом.
 *
 * ЗВІДКИ СПИСОК МОДЕЛЕЙ. Знімок усередині pi зібраний на момент випуску пакета
 * й відстає на місяці, а разом зі списком у ньому застигають ціни. Тому список
 * OpenRouter питаємо в самого OpenRouter — один раз, на тому ж завантаженні, —
 * і накладаємо на знімок: свіже перекриває застигле, нове додається, а те, чого
 * в живому каталозі немає (варіанти `:batch`, наприклад), лишається зі знімка.
 * Вміння ходити до моделі при цьому нікуди не переїжджає: воно було й лишилось
 * за pi, ми лише кажемо йому, що модель існує.
 *
 * Groq лишається на знімку: у нього сім моделей, усі платні за каталогом, і
 * жодної з тих бід, через які знадобився живий список.
 */

type Ai = typeof import("@earendil-works/pi-ai");
type AgentCore = typeof import("@earendil-works/pi-agent-core");
type OpenRouter = typeof import("@earendil-works/pi-ai/providers/openrouter");
type Provider = ReturnType<OpenRouter["openrouterProvider"]>;

export type Pi = {
  ai: Ai;
  core: AgentCore;
  models: ReturnType<Ai["createModels"]>;
};

/** Провайдери, які ходять через pi. Claude сюди не входить — він по підписці. */
export const PI_PROVIDERS: ProviderId[] = ["openrouter", "groq"];

/**
 * Опис моделі в тому обсязі, який нам від неї потрібен.
 *
 * У pi полів більше — спосіб звернення, сумісність, карта рівнів міркування, —
 * і ми їх не називаємо навмисно: читати їх нема кому, а переносяться вони самі
 * разом із рештою об'єкта.
 */
type PiModel = {
  id: string;
  name: string;
  api?: string;
  input: readonly string[];
  reasoning: boolean;
  contextWindow: number;
  maxTokens: number;
  cost: { input: number; output: number; cacheRead: number };
  compat?: unknown;
  thinkingLevelMap?: unknown;
};

/**
 * Зразок, з якого ліпиться модель, якої в знімку не було.
 *
 * Питання не в назві, а в полях, про які живий каталог не розповідає: як до
 * моделі звертатись і які в неї дивацтва сумісності. Беремо не першу-ліпшу, а
 * найпоширенішу форму в знімку — у переважної більшості моделей OpenRouter
 * вона однакова, і саме вона тут означає «звичайна модель OpenRouter».
 */
function houseShape(stock: PiModel[]): PiModel | null {
  const usual = stock.filter((m) => m.api === "openai-completions");
  const counts = new Map<string, number>();
  for (const m of usual) {
    const key = JSON.stringify(m.compat ?? null);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let best: string | null = null;
  for (const [key, n] of counts) {
    if (best === null || n > (counts.get(best) ?? 0)) best = key;
  }
  return usual.find((m) => JSON.stringify(m.compat ?? null) === best) ?? usual[0] ?? null;
}

/** Те, що живий каталог знає краще за знімок. Решта полів лишається як була. */
const overlay = (base: PiModel, row: LiveModel): PiModel => ({
  ...base,
  id: row.id,
  name: row.name,
  contextWindow: row.contextWindow,
  maxTokens: row.maxTokens,
  cost: { ...base.cost, ...row.cost },
  input: [...row.input],
  reasoning: row.reasoning,
});

/**
 * Модель, якої в знімку не було.
 *
 * Від зразка їй дістається спосіб звернення й дивацтва сумісності, а от карту
 * глибин міркування вона мусить мати власну: чужа обіцяла б рівні, яких у неї
 * немає, — і вибір «думай глибше» упирався б у відмову замість роботи.
 */
const born = (shape: PiModel, row: LiveModel): PiModel => ({
  ...overlay(shape, row),
  thinkingLevelMap: row.thinking,
});

/** Провайдер із тим самим умінням ходити, але зі свіжим списком моделей. */
function withLive(base: Provider, rows: LiveModel[]): Provider {
  const stock = base.getModels() as unknown as PiModel[];
  const shape = houseShape(stock);
  if (!shape) return base;

  const merged = new Map(stock.map((m) => [m.id, m]));
  for (const row of rows) {
    const known = merged.get(row.id);
    merged.set(row.id, known ? overlay(known, row) : born(shape, row));
  }

  const all = [...merged.values()];
  // Провайдер pi віддає список замиканням, тож підмінити його можна лише так:
  // той самий об'єкт, одна перекрита функція. Усе інше — звернення до мережі,
  // авторизація, потік подій — лишається їхнім.
  return { ...base, getModels: () => all } as unknown as Provider;
}

/**
 * Живі рядки каталогу — за ідентифікатором.
 *
 * Тримаємо їх поруч із моделями, бо одну ознаку pi не зберігає взагалі: чи
 * вміє модель інструменти. Без неї крок сцен можна було б поставити на модель,
 * яка ніколи не викличе жодного інструмента, і дізнатись про це лише з порожніх
 * файлів через півгодини.
 */
let live: Map<string, LiveModel> | null = null;

let loading: Promise<Pi> | null = null;

export function pi(): Promise<Pi> {
  loading ??= (async () => {
    const [ai, core, openrouter, groq] = await Promise.all([
      importEsm<Ai>("@earendil-works/pi-ai"),
      importEsm<AgentCore>("@earendil-works/pi-agent-core"),
      importEsm<OpenRouter>("@earendil-works/pi-ai/providers/openrouter"),
      importEsm<typeof import("@earendil-works/pi-ai/providers/groq")>(
        "@earendil-works/pi-ai/providers/groq",
      ),
    ]);

    const rows = await liveOpenRouter();
    live = rows ? new Map(rows.map((r) => [r.id, r])) : null;

    const models = ai.createModels();
    const source = openrouter.openrouterProvider();
    models.setProvider(rows ? withLive(source, rows) : source);
    models.setProvider(groq.groqProvider());
    return { ai, core, models };
  })();
  return loading;
}

/**
 * Маршрутизатори OpenRouter — не моделі, і ціни в них немає.
 *
 * `auto` у знімку коштує нуль, `auto-beta` — мінус мільйон: обидва числа
 * означають «залежить від того, куди поїде запит». У списку безкоштовних таке
 * було б пасткою, яка витрачає гроші, а в списку платних — ціною, якої не
 * існує. Решту маршрутизаторів — `fusion`, `pareto-code`, `bodybuilder` —
 * ловить уже не це правило, а жива ціна: OpenRouter віддає її як `-1`, і вони
 * випадають самі. Тут лишились ті, чия неправда записана в самому знімку.
 */
const isRouter = (id: string): boolean => id === "auto" || id.startsWith("openrouter/auto");

/** Від'ємна ціна означає «невідома», а не знижку. */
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
    // Про Groq і про все, чого не було в живій відповіді, ознаки немає. Тоді
    // вважаємо, що інструменти є: так поводився вибір до появи живого каталогу,
    // і відбирати вміння на підставі власного незнання — не діло.
    tools: live?.get(m.id)?.tools ?? true,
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
