import { singleton } from "../../../../platform/singleton";
import { channelBriefs, searchChannels, type ChannelBrief } from "../../../publishing/public-api";
import { isFollowed } from "../../infrastructure/trends/store";

/**
 * Пошук каналів ніші — щоб список не доводилось складати вручну.
 *
 * Головне рішення тут — ЯК шукати, і воно про ціну. У Data API для цього є
 * `search.list`, і коштує він сто одиниць за запит: шістнадцята частина доби за
 * одне питання, дорожче за два тижні щоденних обходів разом узятих. Три-чотири
 * спроби підібрати формулювання — і квоти на публікацію вже немає.
 *
 * Тому основний шлях інший: та сама сторінка видачі, яку відкриває людина,
 * прочитана нами. Вона не коштує НІЧОГО — це не Data API, — і віддає рівно те,
 * що потрібно: ідентифікатори каналів у порядку доречності. Правду про них
 * (підписники, кількість відео, плейлист завантажень) добираємо одним
 * `channels.list` на всю сторінку — п'ятдесят каналів за ОДНУ одиницю.
 *
 * Разом: пошук коштує одиницю замість ста, а додавання знайденого — нічого,
 * бо картка вже в руках.
 *
 * Розмітка чужої сторінки — річ ненадійна, і ставлення до неї відповідне:
 * зламалась — кажемо про це прямо й пропонуємо дорогий шлях кнопкою, а не
 * підмінюємо його мовчки. Сто одиниць мають витрачатись зі згоди.
 */

/** Фільтр «канали» в адресі видачі YouTube. */
const CHANNEL_FILTER = "EgIQAg%3D%3D";

/** Більше однієї сторінки видачі не читаємо: далі йде вже не ніша, а все підряд. */
const MAX_CANDIDATES = 30;

export type Candidate = ChannelBrief & {
  /** Уже в списку — тоді замість кнопки «додати» показуємо це. */
  known: boolean;
};

export type Discovery = {
  query: string;
  candidates: Candidate[];
  /** Звідки взялись: `page` — безкоштовно, `api` — за сто одиниць. */
  source: "page" | "api";
  /** Скільки одиниць квоти пішло на цей пошук. */
  units: number;
  /**
   * Сторінка не прочиталась, і є лише платний шлях.
   *
   * Не робимо цього самі: сто одиниць — це рішення людини, а не наслідок
   * зміни чужої розмітки.
   */
  needsApi: boolean;
};

// ── безкоштовний шлях: сторінка видачі ──────────────────────────────────────

/**
 * Дані, на яких YouTube малює сторінку, лежать у ній самій.
 *
 * Один об'єкт у `<script>`, і в ньому вже все, що показано на екрані. Читати
 * розмітку елементів не треба — вона змінюється щомісяця, а цей об'єкт живе
 * роками.
 */
function initialData(html: string): unknown | null {
  const start = html.indexOf("var ytInitialData = ");
  if (start < 0) return null;

  const from = start + "var ytInitialData = ".length;
  const end = html.indexOf(";</script>", from);
  if (end < 0) return null;

  try {
    return JSON.parse(html.slice(from, end));
  } catch {
    return null;
  }
}

/** Обхід дерева видачі: збираємо картки каналів у тому порядку, в якому вони йдуть. */
function channelIds(data: unknown): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();

  const walk = (node: unknown) => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (typeof node !== "object" || node === null) return;

    const record = node as Record<string, unknown>;
    const renderer = record.channelRenderer as { channelId?: unknown } | undefined;
    const id = renderer?.channelId;

    if (typeof id === "string" && /^UC[\w-]{20,}$/.test(id) && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }

    for (const value of Object.values(record)) walk(value);
  };

  walk(data);
  return ids;
}

async function fromPage(query: string, signal?: AbortSignal): Promise<string[]> {
  const url =
    `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}` +
    `&sp=${CHANNEL_FILTER}`;

  try {
    const res = await fetch(url, {
      signal,
      headers: {
        // Без цих двох YouTube віддає сторінку-заглушку для застарілого браузера.
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36",
        "accept-language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) return [];

    const data = initialData(await res.text());
    return data ? channelIds(data).slice(0, MAX_CANDIDATES) : [];
  } catch {
    return [];
  }
}

// ── знайдене про запас ──────────────────────────────────────────────────────

/**
 * Картки щойно знайдених каналів.
 *
 * Тільки заради того, щоб додавання не коштувало вдруге: `channels.list` за
 * них уже заплачено, і питати те саме вдруге, коли людина натисне «додати», —
 * це одиниця на кожен канал зі списку. Півгодини вистачає з запасом: за цей
 * час або додали, або пішли.
 */
const TTL_MS = 30 * 60_000;

type Cache = Map<string, { at: number; brief: ChannelBrief }>;

const cache = singleton<Cache>("trends.discovered.v1", () => new Map());

function remember(briefs: ChannelBrief[]) {
  const at = Date.now();
  for (const brief of briefs) cache.set(brief.id, { at, brief });

  // Прибирання протухлого тут же: окремий таймер заради десятка рядків — зайве.
  for (const [id, entry] of cache) {
    if (at - entry.at > TTL_MS) cache.delete(id);
  }
}

/** Картка каналу, за яку вже заплачено. `null` — треба питати Google. */
export function recall(id: string): ChannelBrief | null {
  const entry = cache.get(id);
  if (!entry) return null;
  if (Date.now() - entry.at > TTL_MS) {
    cache.delete(id);
    return null;
  }
  return entry.brief;
}

// ── сам пошук ───────────────────────────────────────────────────────────────

/**
 * Пошук — для списку нашого каналу `owner`: від його імені й коштом квоти
 * його проєкту, а «вже в списку» — у ЙОГО списку.
 */
export async function discover(
  owner: string,
  query: string,
  opts: { paid?: boolean; signal?: AbortSignal } = {},
): Promise<Discovery> {
  const trimmed = query.trim();
  if (!trimmed) throw new Error("вкажіть, що шукати");

  let source: Discovery["source"] = "page";
  let units = 0;
  let ids = opts.paid ? [] : await fromPage(trimmed, opts.signal);

  if (ids.length === 0) {
    if (!opts.paid) {
      return { query: trimmed, candidates: [], source: "page", units: 0, needsApi: true };
    }
    ids = await searchChannels(trimmed, opts.signal, owner || null);
    source = "api";
    units += 100;
  }

  const briefs = await channelBriefs(ids, opts.signal, owner || null);
  units += Math.ceil(ids.length / 50);
  remember(briefs);

  return {
    query: trimmed,
    candidates: briefs.map((brief) => ({ ...brief, known: isFollowed(owner, brief.id) })),
    source,
    units,
    needsApi: false,
  };
}
