import type { ModelInfo } from "@ycb/contracts";

/**
 * Моделі підписки — так, як їх бачить сам Claude Code.
 *
 * Раніше тут був список із трьох рядків, звірений руками з CLI від серпня. За
 * місяць він застарів двічі: вийшов Sonnet 5 — дешевший за Sonnet 4 і з вікном
 * у мільйон, — а за ним Opus 5.5, про яку список не знав зовсім. Тому список
 * тепер питаємо в CLI: на рукостискання `initialize` він відповідає переліком
 * моделей, доступних цьому акаунту, — тим самим, що в його меню `/model`, — і
 * окремо тими, що вже вийшли, але йому ще недоступні.
 *
 * Цін і вікон контексту в тій відповіді немає. Їх беремо з реєстру моделей,
 * який лежить у самому виконуваному файлі CLI: там у кожної моделі тариф
 * (`pricing: "tier_5_25"`) і вікно, а поруч — розшифровка тарифів.
 *
 * Тут лише розбір цих двох джерел — жодного виклику назовні. Правила
 * перевіряються тестом на зразках, знятих із живого CLI.
 */

/** Рядок меню моделей, як його віддає `initialize`. */
export type CliModel = {
  /** Що передається в `--model`: псевдонім (`opus`) або повний id. */
  value: string;
  /** У що псевдонім розгортається зараз: `claude-opus-5`. */
  resolvedModel?: string;
  displayName?: string;
  description?: string;
  supportsEffort?: boolean;
  supportedEffortLevels?: string[];
  disabled?: boolean;
};

/** Те з відповіді на рукостискання, що стосується моделей. */
export type CliModels = {
  models: CliModel[];
  /** Вийшли, але цьому CLI недоступні: «Update to 2.1.280+ to use Opus 5.5». */
  unavailable: CliModel[];
  /** Тариф акаунта словами CLI: «Claude Pro». Пошта акаунта сюди не потрапляє. */
  plan: string | null;
};

export type Price = { input: number; output: number; cacheRead: number };

/** Модель із реєстру всередині CLI. */
export type RegistryModel = {
  id: string;
  family: string;
  name: string;
  /** Під яким id модель ходить до Anthropic напряму — його й повертає `resolvedModel`. */
  firstParty: string | null;
  pricing: string | null;
  /** Вікно контексту в токенах. */
  window: number | null;
};

export type Registry = { models: RegistryModel[]; tiers: Record<string, Price> };

/** Ціна, якої ніхто не назвав. Від'ємна — як у живому каталозі OpenRouter. */
export const UNKNOWN_PRICE: Price = { input: -1, output: -1, cacheRead: -1 };

/**
 * Що відомо про сімейства — на випадок, коли реєстру немає.
 *
 * Список однаково приходить від CLI; звідси беруться лише ціна й вікно, якщо
 * розбір реєстру колись розійдеться з форматом нового CLI, і наші слова про
 * призначення. Цифри — з реєстру CLI 2.1.270.
 */
const FAMILIES: Record<string, { power: number; rank: string; purpose: string; price: Price; contextK: number }> = {
  fable: {
    power: 3,
    rank: "найсильніша",
    purpose: "для найважчого й найдовшого",
    price: { input: 10, output: 50, cacheRead: 0.25 },
    contextK: 1000,
  },
  opus: {
    power: 3,
    rank: "сильна",
    purpose: "коли текст мусить бути точним, а сцени складні",
    price: { input: 5, output: 25, cacheRead: 0.5 },
    contextK: 1000,
  },
  sonnet: {
    power: 2,
    rank: "робоча",
    purpose: "типовий вибір — тримає весь конвеєр",
    price: { input: 2, output: 10, cacheRead: 0.2 },
    contextK: 1000,
  },
  haiku: {
    power: 1,
    rank: "найдешевша",
    purpose: "прогін «на перевірку»: дешево, але текст простіший",
    price: { input: 1, output: 5, cacheRead: 0.1 },
    contextK: 200,
  },
};

/**
 * Сімейства, що входять у підписку без доплати.
 *
 * Решта ставиться лише з підтвердженням, навіть якщо CLI про гроші промовчав:
 * так він і мовчить у першу мить після старту, поки не підтягнув налаштування
 * акаунта, — а Fable 5.1 на Pro списує usage credits. Зайве питання дешевше за
 * рахунок, про який дізнались наприкінці місяця.
 */
const INCLUDED = new Set(["opus", "sonnet", "haiku"]);

const CREDITS_NOTE = "поза підпискою — списує usage credits";

/** Сімейство з id чи назви: `claude-opus-5-5` → `opus`, `claude-3-5-haiku` → `haiku`. */
export function familyOf(id: string): string {
  const parts = id.toLowerCase().replace(/^claude-/, "").split(/[-\s]/);
  return parts.find((p) => /^[a-z]+$/.test(p)) ?? "claude";
}

/** `claude-opus-5-5` → «Opus 5.5», `claude-haiku-4-5-20251001` → «Haiku 4.5». */
export function titleFromId(id: string): string {
  const bare = id.replace(/\[.*\]$/, "").replace(/^claude-/, "").replace(/-\d{8}$/, "");
  const parts = bare.split("-");
  const family = parts.find((p) => /^[a-z]+$/.test(p));
  if (!family) return id;
  const version = parts.filter((p) => /^\d+$/.test(p)).join(".");
  return `${family[0]!.toUpperCase()}${family.slice(1)}${version ? ` ${version}` : ""}`;
}

/** Модель реєстру за тим, у що розгортається пункт меню. */
function entryOf(resolved: string, registry: Registry | null): RegistryModel | null {
  if (!registry) return null;
  const bare = resolved.replace(/\[.*\]$/, "");
  return (
    registry.models.find((m) => m.firstParty === bare || m.id === bare) ??
    registry.models.find((m) => bare.startsWith(`${m.id}-`)) ??
    null
  );
}

/** «Opus 5» на початку опису — це назва, а не опис. */
const isName = (text: string) => /^[A-Z][a-z]+ \d+(\.\d+)*$/.test(text);

/**
 * Опис CLI — на наші слова.
 *
 * Два його шматки важать для підписки більше за решту: «~2× usage vs Sonnet»
 * каже, як швидко модель з'їдає ліміт, а «Requires usage credits» — що вона
 * взагалі поза підпискою. Решта — загальні слова, яких у відомих сімейств і
 * так видно наші.
 */
function notesOf(description: string | undefined) {
  let usage: string | null = null;
  let credits = false;
  const rest: string[] = [];

  for (const part of (description ?? "").split(" · ").map((p) => p.trim()).filter(Boolean)) {
    const weight = part.match(/^~?(\d+(?:\.\d+)?)×\s*usage vs (\w+)/i);
    if (weight) {
      usage = `≈${weight[1]}× ліміту проти ${weight[2]}`;
      continue;
    }
    if (/usage credits|extra usage/i.test(part)) {
      credits = true;
      continue;
    }
    if (!isName(part)) rest.push(part);
  }
  return { usage, credits, rest: rest.join(" · ") || null };
}

/** Чому модель недоступна — нашими словами, з версією, до якої треба оновитись. */
export function blockedReason(model: CliModel, version: string | null): string {
  const need = neededVersion(model);
  if (need && version && !olderThan(version, need)) {
    return "Claude Code уже потрібної версії, але ще не підхопив налаштувань акаунта — список оновиться з наступною звіркою";
  }
  if (need) return `потрібен Claude Code ${need}+${version ? `, зараз ${version}` : ""}`;
  return model.description?.trim() || "Claude Code каже, що ця модель зараз недоступна";
}

/**
 * Відповідь, що суперечить сама собі: «оновіться до 2.1.280», сказане версією 2.1.280.
 *
 * Так відповідає перший запуск щойно оновленого CLI: налаштування акаунта в
 * нього ще збережені старою версією, а свіжі він підтягує по ходу. За кілька
 * секунд друга відповідь уже правдива.
 */
export const staleAnswer = (cli: CliModels, version: string | null): boolean =>
  !!version &&
  cli.unavailable.some((model) => {
    const need = neededVersion(model);
    return need !== null && !olderThan(version, need);
  });

/** До якої версії CLI просить оновитись пункт меню; `null` — не просить. */
export const neededVersion = (model: CliModel): string | null =>
  model.description?.match(/update to v?(\d+(?:\.\d+)+)\+?/i)?.[1] ?? null;

/** Порівняння версій `2.1.270` і `2.1.280` — по числах, а не по рядках. */
export function olderThan(version: string, than: string): boolean {
  const a = version.split(".").map(Number);
  const b = than.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d < 0;
  }
  return false;
}

/**
 * До якої версії CLI треба дорости, щоб узяти всі вийшлі моделі; `null` —
 * нічого не чекає.
 *
 * Найсвіжіша з вимог, а не перша: оновлення до неї покриває й решту.
 */
export function updateWanted(cli: CliModels, version: string | null): string | null {
  const needs = cli.unavailable
    .map(neededVersion)
    .filter((need): need is string => need !== null && (!version || olderThan(version, need)));
  return needs.reduce<string | null>((top, need) => (!top || olderThan(top, need) ? need : top), null);
}

function toModel(item: CliModel, registry: Registry | null, unavailable: string | null): ModelInfo {
  // У недоступних `resolvedModel` — службова мітка (`cc-update-required-1`), а не id.
  const resolved = unavailable || !item.resolvedModel ? item.value : item.resolvedModel;
  const entry = unavailable ? null : entryOf(resolved, registry);

  const title = unavailable
    ? (item.displayName ?? item.value).replace(/\s*\(disabled\)\s*$/i, "")
    : (entry?.name ??
      (item.description && isName(item.description.split(" · ")[0]!.trim())
        ? item.description.split(" · ")[0]!.trim()
        : resolved.startsWith("claude-")
          ? titleFromId(resolved)
          : (item.displayName ?? item.value)));

  const family = entry?.family ?? familyOf(unavailable ? title : resolved);
  const known = FAMILIES[family];
  const notes = notesOf(item.description);
  const credits = notes.credits || !INCLUDED.has(family);

  const tier = entry?.pricing ? registry?.tiers[entry.pricing] : undefined;
  const price = tier ?? known?.price ?? UNKNOWN_PRICE;
  const contextK = /\[1m\]$/i.test(item.value)
    ? 1000
    : entry?.window
      ? Math.round(entry.window / 1000)
      : (known?.contextK ?? 200);

  return {
    provider: "anthropic",
    id: item.value,
    title,
    power: known?.power ?? 2,
    rank: known?.rank ?? "нова",
    purpose: [known?.purpose ?? notes.rest, notes.usage, credits ? CREDITS_NOTE : null]
      .filter(Boolean)
      .join(" · "),
    price,
    contextK,
    free: false,
    confirm: credits,
    credits,
    vision: true,
    reasoning: true,
    tools: true,
    efforts: item.supportedEffortLevels?.length ? [...item.supportedEffortLevels] : [],
    ...(!unavailable && item.resolvedModel ? { resolved: item.resolvedModel } : {}),
    ...(unavailable ? { unavailable } : {}),
  };
}

/**
 * Каталог підписки з відповіді CLI.
 *
 * `default` — не модель, а вказівник на одну з тих, що вже в списку, тож він
 * пропускається; лишається лише тоді, коли вказує на щось, чого окремим
 * рядком немає. Недоступні стають у кінець із причиною замість ціни.
 */
export function catalogFromCli(cli: CliModels, registry: Registry | null, version: string | null): ModelInfo[] {
  const out: ModelInfo[] = [];
  const seen = new Set<string>();
  const resolvedOf = (m: CliModel) => m.resolvedModel ?? m.value;

  for (const item of cli.models) {
    if (seen.has(item.value)) continue;
    if (
      item.value === "default" &&
      cli.models.some((other) => other.value !== "default" && resolvedOf(other) === resolvedOf(item))
    ) {
      continue;
    }
    seen.add(item.value);
    out.push(toModel(item, registry, null));
  }

  // Недоступна модель, яка вже є серед доступних під тією ж назвою, — хвіст
  // застарілих налаштувань: «Opus 5.5 — оновіться» поруч із `opus`, що вже
  // розгортається в Opus 5.5. Показати обидві означало б суперечити самим собі.
  const available = new Set(out.map((m) => m.title.toLowerCase()));
  for (const item of cli.unavailable) {
    if (seen.has(item.value)) continue;
    const model = toModel(item, registry, blockedReason(item, version));
    if (available.has(model.title.toLowerCase())) continue;
    seen.add(item.value);
    out.push(model);
  }

  return out;
}

/* ─── Реєстр усередині виконуваного файлу ─────────────────────────────── */

/** Об'єкт від відкривальної дужки до парної; `null` — обрізаний кінцем шматка. */
function balanced(text: string, start: number, limit = 12_000): string | null {
  let depth = 0;
  const end = Math.min(text.length, start + limit);
  for (let i = start; i < end; i++) {
    const c = text[i];
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

const num = (raw: string | undefined): number | null => {
  if (raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
};

/**
 * Дописати в реєстр те, що знайшлося в шматку тексту.
 *
 * Файл читається шматками з перекриттям, тож та сама модель може трапитись
 * двічі — друга копія пропускається. Формат — мініфікований JS; поле, якого
 * в ньому не виявилось, лишається порожнім, і тоді спрацьовує запас за
 * сімейством.
 */
export function scanRegistry(text: string, into: Registry): void {
  const head = /\{id:"(claude-[a-z0-9-]+)",family:"([a-z]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = head.exec(text))) {
    const id = match[1]!;
    if (into.models.some((m) => m.id === id)) continue;
    const body = balanced(text, match.index);
    if (!body) continue;
    into.models.push({
      id,
      family: match[2]!,
      name: body.match(/display_name:"([^"]+)"/)?.[1] ?? titleFromId(id),
      firstParty: body.match(/first_party:"([^"]+)"/)?.[1] ?? null,
      pricing: body.match(/pricing:"([^"]+)"/)?.[1] ?? null,
      window: num(body.match(/context:\{window:([\d.e+]+)/)?.[1]),
    });
  }

  // Тарифи шукаються за власною будовою — `ім'я:{input:…,output:…,…cache_read:…}`, —
  // а не за ключем таблиці: ім'я ключа в мініфікованому коді змінюється легше.
  const tier = /([a-z0-9_]+):\{input:([\d.e+]+),output:([\d.e+]+)[^{}]*?cache_read:([\d.e+]+)/g;
  let t: RegExpExecArray | null;
  while ((t = tier.exec(text))) {
    const [input, output, cacheRead] = [num(t[2]), num(t[3]), num(t[4])];
    if (input !== null && output !== null && cacheRead !== null) {
      into.tiers[t[1]!] ??= { input, output, cacheRead };
    }
  }
}
