import path from "node:path";
import { API } from "./youtube-api";
import { api, type Spend } from "./client";

/**
 * Чужі канали — для дошки трендів.
 *
 * Ті самі виклики, тільки про чужі відео: знайти канал за посиланням чи ручкою,
 * дочитати його свіжі завантаження, дізнатись тривалість і перегляди. Лежить
 * окремо від власних відео, бо питання різні: там — «що з нашим випуском», тут
 * — «що зараз заходить у ніші».
 */

// ── чужі канали: збір для трендів ───────────────────────────────────────────

/**
 * Усе, що потрібно, аби спостерігати за чужим каналом.
 *
 * Ці виклики — єдине, чим тренди торкаються мережі, і всі вони свідомо дешеві.
 * `search.list` тут немає й не буде: він коштує 100 одиниць за запит, тобто
 * шістнадцяту частину доби за одне питання. Обхід каналу через плейлист
 * завантажень дає ті самі свіжі відео за дві одиниці — у п'ятдесят разів
 * дешевше, і з повною статистикою замість урізаної.
 */

export type ChannelBrief = {
  id: string;
  title: string;
  /** Плейлист завантажень: `UU…` — той самий id каналу з іншою другою літерою. */
  uploads: string;
  handle: string | null;
  thumb: string | null;
  /** Підписники. `null` — канал їх ховає. */
  subs: number | null;
  /**
   * Перегляди каналу за весь час. `null` — YouTube про них змовчав.
   *
   * Трендам це число ні до чого — вони питають про чуже й дивляться на окремі
   * відео. Потрібне воно аналітиці власного каналу, і береться саме тут, бо
   * приїжджає воно тією ж відповіддю, що й підписники: не питати про нього
   * означало б викинути вже оплачене.
   */
  views: number | null;
  videoCount: number | null;
  /** Опис каналу. Потрібен лише пошуку — щоб було видно, про що канал. */
  description: string | null;
};

type ChannelItem = {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    customUrl?: string;
    thumbnails?: { default?: { url?: string }; medium?: { url?: string } };
  };
  contentDetails?: { relatedPlaylists?: { uploads?: string } };
  statistics?: {
    subscriberCount?: string;
    viewCount?: string;
    videoCount?: string;
    hiddenSubscriberCount?: boolean;
  };
};

const CHANNEL_PARTS = "part=snippet,contentDetails,statistics";

const num = (value: string | undefined): number | null => {
  if (value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

function briefOf(item: ChannelItem): ChannelBrief | null {
  const uploads = item.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) return null;

  return {
    id: item.id,
    title: item.snippet?.title ?? item.id,
    uploads,
    handle: item.snippet?.customUrl ?? null,
    thumb: item.snippet?.thumbnails?.default?.url ?? null,
    subs: item.statistics?.hiddenSubscriberCount ? null : num(item.statistics?.subscriberCount),
    views: num(item.statistics?.viewCount),
    videoCount: num(item.statistics?.videoCount),
    description: item.snippet?.description?.trim() || null,
  };
}

/**
 * Картки багатьох каналів одним запитом.
 *
 * П'ятдесят каналів за ОДНУ одиницю — те, на чому тримається весь пошук ніші.
 * Знайти кандидатів можна безкоштовно, зі сторінки видачі; а от дізнатись про
 * них правду — підписників, кількість відео, плейлист завантажень — інакше
 * коштувало б по одиниці за кожного.
 */
export async function channelBriefs(
  ids: string[],
  signal?: AbortSignal,
  channel?: string | null,
): Promise<ChannelBrief[]> {
  if (ids.length === 0) return [];

  const out: ChannelBrief[] = [];

  for (let i = 0; i < ids.length; i += 50) {
    const data = await api<{ items?: ChannelItem[] }>(
      `${API}/channels?${CHANNEL_PARTS}&id=${ids.slice(i, i + 50).join(",")}`,
      "channels.list",
      { signal },
      { note: "пошук каналів ніші", channel },
    );

    for (const item of data.items ?? []) {
      const brief = briefOf(item);
      if (brief) out.push(brief);
    }
  }

  // Порядок видачі — це і є доречність, і Google його не зберігає: він віддає
  // канали в порядку id. Відновлюємо той, у якому їх знайшли.
  const rank = new Map(ids.map((id, i) => [id, i]));
  return out.sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
}

/**
 * Пошук каналів засобами самого API.
 *
 * СТО ОДИНИЦЬ ЗА ЗАПИТ — шістнадцята частина доби за одне питання, дорожче за
 * два тижні щоденних обходів. Тому це запасний шлях, а не основний: спершу
 * пробуємо ту саму видачу зі сторінки, яка не коштує нічого, і сюди доходимо
 * лише тоді, коли розмітка сторінки змінилась і читати її стало нічим.
 */
export async function searchChannels(
  query: string,
  signal?: AbortSignal,
  channel?: string | null,
): Promise<string[]> {
  const data = await api<{ items?: { id?: { channelId?: string } }[] }>(
    `${API}/search?part=snippet&type=channel&maxResults=25&q=${encodeURIComponent(query)}`,
    "search.list",
    { signal },
    { note: `пошук каналів: ${query}`, channel },
  );

  return (data.items ?? [])
    .map((item) => item.id?.channelId)
    .filter((id): id is string => Boolean(id));
}

/**
 * Що саме вписали в поле «канал».
 *
 * Приймаємо все, що можна скопіювати з адресного рядка: посилання на канал, на
 * ручку, на старий `/user/`, або самі `UC…` чи `@handle`. Назву каналу
 * словами — ні, і це не лінощі: пошук за назвою — це `search.list` за сотню
 * одиниць, тобто дорожче за весь щоденний обхід разом узятий. Посилання
 * копіюється за секунду.
 */
type Lookup =
  | { kind: "id"; value: string }
  | { kind: "handle"; value: string }
  | { kind: "user"; value: string }
  | { kind: "page"; value: string };

export function parseChannelQuery(input: string): Lookup | null {
  const raw = input.trim();
  if (!raw) return null;

  if (/^UC[\w-]{20,}$/.test(raw)) return { kind: "id", value: raw };
  if (raw.startsWith("@")) return { kind: "handle", value: raw };

  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let path: string;
  try {
    const parsed = new URL(url);
    if (!/(^|\.)youtube\.com$/i.test(parsed.hostname)) return null;
    path = parsed.pathname;
  } catch {
    return null;
  }

  const channel = /^\/channel\/(UC[\w-]{20,})/.exec(path);
  if (channel) return { kind: "id", value: channel[1]! };

  const handle = /^\/(@[\w.-]+)/.exec(path);
  if (handle) return { kind: "handle", value: handle[1]! };

  const user = /^\/user\/([\w.-]+)/.exec(path);
  if (user) return { kind: "user", value: user[1]! };

  // `/c/CustomName` API не вміє шукати взагалі — жодним параметром. Лишається
  // сама сторінка каналу: id лежить у її розмітці, і читання її нічого не
  // коштує, бо це не Data API.
  if (/^\/c\//.test(path)) return { kind: "page", value: url };

  return null;
}

/**
 * Дістати id каналу зі сторінки.
 *
 * Безкоштовно й повз квоту: це звичайний GET публічної сторінки. Потрібно лише
 * для старих `/c/…` адрес, яких API не розбирає жодним параметром.
 */
async function channelIdFromPage(url: string, signal?: AbortSignal): Promise<string | null> {
  const res = await fetch(url, {
    signal,
    headers: { "accept-language": "en", "user-agent": "Mozilla/5.0" },
  });
  if (!res.ok) return null;

  const html = await res.text();
  return /"(?:channelId|externalId)":"(UC[\w-]{20,})"/.exec(html)?.[1] ?? null;
}

/** Канал за посиланням або ручкою. `null` — такого каналу немає. */
export async function lookupChannel(
  input: string,
  signal?: AbortSignal,
  channel?: string | null,
): Promise<ChannelBrief | null> {
  let lookup = parseChannelQuery(input);
  if (!lookup) return null;

  if (lookup.kind === "page") {
    const id = await channelIdFromPage(lookup.value, signal);
    if (!id) return null;
    lookup = { kind: "id", value: id };
  }

  const param =
    lookup.kind === "id"
      ? `id=${encodeURIComponent(lookup.value)}`
      : lookup.kind === "handle"
        ? `forHandle=${encodeURIComponent(lookup.value)}`
        : `forUsername=${encodeURIComponent(lookup.value)}`;

  const data = await api<{ items?: ChannelItem[] }>(
    `${API}/channels?${CHANNEL_PARTS}&${param}`,
    "channels.list",
    { signal },
    { note: "пошук каналу для трендів", channel },
  );

  const item = data.items?.[0];
  return item ? briefOf(item) : null;
}

/** Ті самі дані, але для каналу, який уже в списку, — на випадок перейменування. */
export async function channelBrief(
  channelId: string,
  signal?: AbortSignal,
  spend: Spend = { note: "оновлення каналу трендів" },
): Promise<ChannelBrief | null> {
  const data = await api<{ items?: ChannelItem[] }>(
    `${API}/channels?${CHANNEL_PARTS}&id=${encodeURIComponent(channelId)}`,
    "channels.list",
    { signal },
    spend,
  );

  const item = data.items?.[0];
  return item ? briefOf(item) : null;
}

/**
 * Свіжі завантаження каналу — одним запитом за одну одиницю.
 *
 * П'ятдесят — межа однієї сторінки, і другої нам не треба: медіана рахується
 * саме по цих п'ятдесяти, а старіше до питання «що зайшло зараз» стосунку не
 * має.
 */
export async function recentUploads(
  playlistId: string,
  signal?: AbortSignal,
  spend: Spend = { note: "обхід трендів" },
): Promise<string[]> {
  const data = await api<{ items?: { contentDetails?: { videoId?: string } }[] }>(
    `${API}/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(playlistId)}`,
    "playlistItems.list",
    { signal },
    spend,
  );

  return (data.items ?? [])
    .map((item) => item.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id));
}

export type VideoFacts = {
  id: string;
  channelId: string;
  title: string;
  publishedAt: number;
  durationSec: number;
  views: number;
  likes: number | null;
  comments: number | null;
  thumb: string | null;
  /** Опис — з нього аналітика бере розділи відео. */
  description: string | null;
  /** `public`, `unlisted`, `private` — приховане бачить лише власник. */
  privacy: string | null;
  /** Відео заплановане: мить виходу. `null` — уже вийшло або не планувалось. */
  scheduledAt: number | null;
};

type FactsItem = {
  id: string;
  snippet?: {
    channelId?: string;
    title?: string;
    description?: string;
    publishedAt?: string;
    thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
  };
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
  status?: { privacyStatus?: string; publishAt?: string };
};

/** Мить запланованого виходу. Минула — вже не план: відео вийшло. */
function scheduledOf(iso: string | undefined): number | null {
  const at = Date.parse(iso ?? "");
  return Number.isNaN(at) || at <= Date.now() ? null : at;
}

/** `PT1H2M3S` → секунди. Довжина відрізняє шортс від відео, і лише для цього потрібна. */
export function parseDuration(iso: string | undefined): number {
  if (!iso) return 0;
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!m) return 0;
  const [, d, h, min, s] = m;
  return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(min ?? 0) * 60 + Number(s ?? 0);
}

/**
 * Статистика пачкою: до п'ятдесяти відео за одну одиницю квоти.
 *
 * Саме заради цього обхід іде через плейлист, а не через пошук: `search.list`
 * переглядів не віддає взагалі, і за ними все одно довелось би йти сюди.
 *
 * `status` — у ту саму одиницю: Google рахує квоту за запит, а не за частини.
 * Без нього заплановане відео на власному каналі виглядало б провалом із
 * нулем переглядів.
 */
export async function videoFacts(
  ids: string[],
  signal?: AbortSignal,
  spend: Spend = { note: "обхід трендів" },
): Promise<VideoFacts[]> {
  if (ids.length === 0) return [];

  const out: VideoFacts[] = [];

  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const data = await api<{ items?: FactsItem[] }>(
      `${API}/videos?part=snippet,statistics,contentDetails,status&id=${batch.join(",")}`,
      "videos.list",
      { signal },
      spend,
    );

    for (const item of data.items ?? []) {
      const publishedAt = Date.parse(item.snippet?.publishedAt ?? "");
      if (!item.snippet?.channelId || Number.isNaN(publishedAt)) continue;

      out.push({
        id: item.id,
        channelId: item.snippet.channelId,
        title: item.snippet.title ?? "",
        publishedAt,
        durationSec: parseDuration(item.contentDetails?.duration),
        views: num(item.statistics?.viewCount) ?? 0,
        likes: num(item.statistics?.likeCount),
        comments: num(item.statistics?.commentCount),
        thumb:
          item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url ?? null,
        description: item.snippet.description?.trim() || null,
        privacy: item.status?.privacyStatus ?? null,
        scheduledAt: scheduledOf(item.status?.publishAt),
      });
    }
  }

  return out;
}
