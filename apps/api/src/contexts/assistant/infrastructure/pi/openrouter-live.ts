import { logger } from "../../../../platform/logging";

/**
 * Живий каталог OpenRouter.
 *
 * Список моделей pi зібраний у пакет на момент його випуску, і відстає він не
 * на дні, а на місяці: у знімку 380 моделей, у живого OpenRouter — 444.
 * Побачити це можна було лише так, як побачив автор: шукати в панелі модель,
 * про яку скрізь пишуть, і не знаходити.
 *
 * Відставання тут не косметичне, бо разом зі списком застигають ціни. Свіжий
 * приклад: `openrouter/fusion` у знімку коштує нуль, і панель показувала його
 * зеленим «безкоштовно» без жодного питання, — а насправді це не модель, а
 * нарада восьми моделей, яку сам OpenRouter оцінює в «4–5× вартості звичайної
 * відповіді» й ціни для неї не називає взагалі. Жива ціна приїжджає як `-1`,
 * і той самий фільтр, що й для решти безцінних, викидає її сам.
 *
 * Тому: список беремо з OpenRouter, а вміння ходити до моделі лишається за pi.
 * Каталог тут відкритий — ключа на нього не треба, і саме тому його видно
 * навіть тоді, коли ключа в нас ще немає.
 *
 * ЯКЩО НЕ ВИЙШЛО. Мережа чужа, і питати її на кожен показ панелі означало б
 * поставити вибір моделі в залежність від чужого сайту. Тому запит один на
 * процес, із коротким терпінням, а відмова означає рівно одне: лишаємось на
 * знімку pi, як і жили досі.
 */

/**
 * Карта глибин: наш рівень → як його називає модель.
 *
 * `null` означає, що такого рівня в неї немає, і pi опустить вибір до
 * найближчого; відсутній ключ — що вирішує сам постачальник.
 */
export type ThinkingMap = Record<string, string | null>;

/** Рядок каталогу в тому вигляді, у якому його розуміє pi. */
export type LiveModel = {
  id: string;
  name: string;
  contextWindow: number;
  maxTokens: number;
  /** Долари за мільйон токенів. Від'ємне — ціни немає (маршрутизатори). */
  cost: { input: number; output: number; cacheRead: number };
  input: ("text" | "image")[];
  reasoning: boolean;
  /** Чи вміє викликати інструменти. У знімку pi цієї ознаки немає взагалі. */
  tools: boolean;
  /** Глибини, які модель приймає; `undefined` — вона про них не каже. */
  thinking: ThinkingMap | undefined;
};

const CATALOG_URL = "https://openrouter.ai/api/v1/models";

/** Скільки чекаємо на чужий сайт, перш ніж лишитись при знімку. */
const PATIENCE_MS = 8_000;

type Row = {
  id?: unknown;
  name?: unknown;
  context_length?: unknown;
  top_provider?: { max_completion_tokens?: unknown } | null;
  pricing?: Record<string, unknown> | null;
  architecture?: { input_modalities?: unknown } | null;
  supported_parameters?: unknown;
  reasoning?: unknown;
};

/**
 * Ціна: в OpenRouter — за один токен і рядком, у pi — за мільйон і числом.
 *
 * `-1` у них означає «залежить від того, куди поїде запит», і це не те саме,
 * що безкоштовно. Усе, чого не розібрали, теж стає від'ємним: невідома ціна
 * безпечніша за вигаданий нуль.
 */
const perMillion = (raw: unknown): number => {
  const n = Number(raw);
  return Number.isFinite(n) ? n * 1_000_000 : -1;
};

/** Ставка кешу буває не вказана — це нуль, а не невідомість. */
const cacheRate = (raw: unknown): number => {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n * 1_000_000 : 0;
};

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];

const positive = (value: unknown, fallback: number): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
};

/** Входи, які розуміє pi. Текст є завжди, навіть коли каталог про нього змовчав. */
function modalities(value: unknown): ("text" | "image")[] {
  const known = strings(value).filter((x): x is "text" | "image" => x === "text" || x === "image");
  return known.includes("text") ? known : ["text", ...known];
}

/** Глибини, якими їх називає pi. `off` стоїть окремо: це не глибина, а відмова. */
const LEVELS = ["minimal", "low", "medium", "high", "xhigh", "max"] as const;

/**
 * Які глибини міркування модель справді приймає.
 *
 * Потрібно це рівно для тих моделей, яких у знімку pi не було: у своїх він цю
 * карту вже має, і чіпати її нема чого. А от новій моделі карту треба звідкись
 * узяти — і взяти її від чужого зразка означало б обіцяти глибини, яких у неї
 * немає. Тому будуємо з того, що OpenRouter каже про неї сам.
 *
 * Правило звірене зі знімком pi на 368 спільних моделях: збігається на 364.
 * Чотири розбіжності — у моделей, які в знімку є, тобто саме там, де ця карта
 * й не застосовується.
 */
function thinkingMap(value: unknown): ThinkingMap | undefined {
  const r = value as { mandatory?: unknown; supported_efforts?: unknown } | null | undefined;
  if (!r || typeof r !== "object") return undefined;

  const efforts = strings(r.supported_efforts);
  // Модель, яка міркує завжди, не вміє `off` — і це все, що про неї відомо.
  if (!efforts.length) return r.mandatory === true ? { off: null } : undefined;

  const map: ThinkingMap = { off: r.mandatory === true ? null : "none" };
  for (const level of LEVELS) map[level] = efforts.includes(level) ? level : null;
  return map;
}

/**
 * Розбір відповіді каталогу.
 *
 * Винесено окремо від запиту навмисно: це єдине місце, де чужий JSON стає
 * нашими числами, і перевірити його треба на зразку, а не походом у мережу.
 * Рядок, у якому немає назви або вікна контексту, просто не береться — чужий
 * каталог не зобов'язаний бути таким, як ми його пам'ятаємо.
 */
export function readCatalog(payload: unknown): LiveModel[] {
  const data = (payload as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];

  const out: LiveModel[] = [];
  for (const raw of data as Row[]) {
    if (typeof raw?.id !== "string" || !raw.id) continue;

    const contextWindow = positive(raw.context_length, 0);
    if (!contextWindow) continue;

    const params = strings(raw.supported_parameters);
    const pricing = raw.pricing ?? {};

    out.push({
      id: raw.id,
      name: typeof raw.name === "string" && raw.name ? raw.name : raw.id,
      contextWindow,
      // Скільки модель готова написати за раз каже постачальник; коли мовчить,
      // беремо чверть вікна — так само, як написано в знімку pi для більшості.
      maxTokens: positive(raw.top_provider?.max_completion_tokens, Math.round(contextWindow / 4)),
      cost: {
        input: perMillion(pricing.prompt),
        output: perMillion(pricing.completion),
        cacheRead: cacheRate(pricing.input_cache_read),
      },
      // У OpenRouter буває ще `video`, у pi — ні. Зайве відкидаємо: обіцяти
      // рушієві вхід, якого він не вміє скласти, гірше, ніж не обіцяти. Текст
      // лишається завжди — модель без жодного входу не буває, а порожній
      // список рушій прочитав би як «не приймає навіть слів».
      input: modalities(raw.architecture?.input_modalities),
      reasoning: params.includes("reasoning") || params.includes("reasoning_effort"),
      tools: params.includes("tools"),
      thinking: thinkingMap(raw.reasoning),
    });
  }
  return out;
}

/** Каталог живцем; `null` — не вийшло, і це не привід падати. */
export async function liveOpenRouter(): Promise<LiveModel[] | null> {
  /*
   * Тести за каталогом у мережу не ходять.
   *
   * Не заради швидкості: договір API знімається знімком, а в ньому є кількість
   * моделей. Дозволити тестові спитати OpenRouter означало б, що знімок міняє
   * не наша правка, а чужий каталог, — і одного дня тест упав би сам по собі,
   * без жодної зміни в коді.
   */
  if (process.env.YCB_NO_LIVE_CATALOG === "1") return null;

  try {
    const res = await fetch(CATALOG_URL, { signal: AbortSignal.timeout(PATIENCE_MS) });
    if (!res.ok) {
      logger.warn(`каталог OpenRouter відповів ${res.status} — лишаємось на знімку pi`, "Models");
      return null;
    }
    const rows = readCatalog(await res.json());
    if (!rows.length) {
      logger.warn("каталог OpenRouter прийшов порожнім — лишаємось на знімку pi", "Models");
      return null;
    }
    return rows;
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    logger.warn(`каталог OpenRouter не відповів (${why}) — лишаємось на знімку pi`, "Models");
    return null;
  }
}
