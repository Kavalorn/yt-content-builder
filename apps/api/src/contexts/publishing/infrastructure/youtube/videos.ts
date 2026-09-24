import { API, YouTubeError } from "./youtube-api";
import { getChannel, mayManage, tokensOf } from "./channels";
import { api } from "./client";

/**
 * Відео, які вже на каналі: стан, розклад, правка.
 *
 * Сюди ж — збір чужих каналів для трендів: запити ті самі, тільки про чужі
 * відео, і квота в них та сама.
 */

// ── правка викладеного ──────────────────────────────────────────────────────

/** Стан відео на каналі: те, чим керує поле `status` у YouTube Data API. */
export type VideoStatus = {
  id: string;
  privacyStatus: string;
  /** ISO-час відкладеного виходу. `null` — або вже вийшло, або дати не було. */
  publishAt: string | null;
  uploadStatus: string | null;
  madeForKids: boolean;
  embeddable: boolean;
  license: string;
  publicStatsViewable: boolean;
};

type VideoItem = {
  id: string;
  status?: {
    privacyStatus?: string;
    publishAt?: string | null;
    uploadStatus?: string;
    selfDeclaredMadeForKids?: boolean;
    madeForKids?: boolean;
    embeddable?: boolean;
    license?: string;
    publicStatsViewable?: boolean;
  };
};

const statusOf = (item: VideoItem): VideoStatus => ({
  id: item.id,
  privacyStatus: item.status?.privacyStatus ?? "private",
  publishAt: item.status?.publishAt ?? null,
  uploadStatus: item.status?.uploadStatus ?? null,
  // Перше поле бачить лише власник відео, друге — рішення YouTube; назад ми
  // віддамо саме «заявлене», тож і читаємо в тому ж порядку.
  madeForKids: item.status?.selfDeclaredMadeForKids ?? item.status?.madeForKids ?? false,
  embeddable: item.status?.embeddable ?? true,
  license: item.status?.license ?? "youtube",
  publicStatsViewable: item.status?.publicStatsViewable ?? true,
});

/** Скільки id `videos.list` бере за один раз. Обмеження Google. */
const IDS_PER_CALL = 50;

/**
 * Стан кількох відео одним запитом.
 *
 * `videos.list` коштує одиницю квоти незалежно від того, одне в ньому id чи
 * півсотні. Питати по одному означало б платити рівно стільки разів, скільки в
 * нас відео, — за ту саму відповідь.
 *
 * У мапі лише те, що на каналі справді є: id, якого YouTube не повернув, — це
 * видалене відео, і мовчазний `null` тут кращий за виняток, бо кожен id у
 * пачці живе своїм життям.
 *
 * Питати треба ключем власника. Заплановане відео — приховане, а приховане
 * YouTube показує лише своєму каналу: чужим ключем воно виглядало б видаленим.
 */
export async function videoStatuses(
  ids: string[],
  channel: string,
  signal?: AbortSignal,
): Promise<Map<string, VideoStatus>> {
  const found = new Map<string, VideoStatus>();

  for (let i = 0; i < ids.length; i += IDS_PER_CALL) {
    const batch = ids.slice(i, i + IDS_PER_CALL);
    const data = await api<{ items?: VideoItem[] }>(
      `${API}/videos?part=status&id=${batch.map(encodeURIComponent).join(",")}`,
      "videos.list",
      { signal },
      { channel },
    );

    for (const item of data.items ?? []) found.set(item.id, statusOf(item));
  }

  return found;
}

/** Що зараз із відео на каналі. `null` — його там немає. */
export async function videoStatus(
  videoId: string,
  channel: string,
  signal?: AbortSignal,
): Promise<VideoStatus | null> {
  const found = await videoStatuses([videoId], channel, signal);
  return found.get(videoId) ?? null;
}

/**
 * Перенести вихід запланованого відео.
 *
 * Стан читається перед правкою не заради ввічливості, а тому що `videos.update`
 * замінює ЧАСТИНУ цілком: усе, чого не передали в `status`, YouTube скидає в
 * типове. Відправити самий `publishAt` означало б заразом зняти «не для дітей»,
 * вбудовування й ліцензію — тобто мовчки поміняти на каналі те, чого ніхто не
 * чіпав.
 *
 * Переносити можна лише те, що ще не вийшло. Відео, у якого дати немає, — це
 * або вже опубліковане, або приховане без плану: у першому випадку переносити
 * нічого (воно на каналі, і його бачили), у другому дата ставиться разом із
 * рішенням публікувати, а не окремою кнопкою.
 */
export async function rescheduleVideo(
  videoId: string,
  publishAt: string,
  channel: string,
  signal?: AbortSignal,
): Promise<VideoStatus> {
  if (!mayManage(tokensOf(getChannel(channel)))) {
    throw new YouTubeError(
      "згода каналу видана без права правити викладене — перепідключіть канал у налаштуваннях",
    );
  }

  const at = Date.parse(publishAt);
  if (Number.isNaN(at)) throw new YouTubeError("час публікації не читається");
  if (at <= Date.now()) throw new YouTubeError("новий час виходу вже минув");

  const current = await videoStatus(videoId, channel, signal);
  if (!current) {
    throw new YouTubeError("відео немає на каналі — можливо, його прибрали руками");
  }

  if (!current.publishAt || Date.parse(current.publishAt) <= Date.now()) {
    throw new YouTubeError(
      current.privacyStatus === "private"
        ? "відео лежить приховане без дати виходу — дату дає сама публікація"
        : "відео вже вийшло на канал — переносити нічого",
    );
  }

  const updated = await api<VideoItem>(
    `${API}/videos?part=status`,
    "videos.update",
    {
      method: "PUT",
      signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: videoId,
        status: {
          // Відкладений вихід існує лише для прихованого відео — те саме
          // правило, що й при вивантаженні.
          privacyStatus: "private",
          publishAt: new Date(at).toISOString(),
          selfDeclaredMadeForKids: current.madeForKids,
          embeddable: current.embeddable,
          license: current.license,
          publicStatsViewable: current.publicStatsViewable,
        },
      }),
    },
    { note: "перенесення дати виходу", channel },
  );

  return statusOf(updated);
}

// ── що видно на відео ───────────────────────────────────────────────────────

/** Назва й мініатюра, які глядач бачить зараз. */
export type VideoLook = {
  id: string;
  title: string;
  /** Мініатюра 320×180 — єдиний розмір без чорних смуг, який є в кожного відео. */
  thumbUrl: string;
};

type SnippetItem = {
  id: string;
  snippet?: { title?: string; thumbnails?: { medium?: { url?: string } } };
};

/**
 * Назва й мініатюра кількох відео одним запитом — одиниця квоти на півсотні.
 *
 * Ключем власника: заплановане відео приховане, і чужим ключем його не видно.
 * Відео, якого YouTube не повернув, у мапі немає — його прибрали з каналу.
 */
export async function videoLooks(
  ids: string[],
  channel: string,
  signal?: AbortSignal,
): Promise<Map<string, VideoLook>> {
  const found = new Map<string, VideoLook>();

  for (let i = 0; i < ids.length; i += IDS_PER_CALL) {
    const batch = ids.slice(i, i + IDS_PER_CALL);
    const data = await api<{ items?: SnippetItem[] }>(
      `${API}/videos?part=snippet&id=${batch.map(encodeURIComponent).join(",")}`,
      "videos.list",
      { signal },
      { note: "A/B-тест: що на відео", channel },
    );

    for (const item of data.items ?? []) {
      found.set(item.id, {
        id: item.id,
        title: item.snippet?.title ?? "",
        thumbUrl:
          item.snippet?.thumbnails?.medium?.url ?? `https://i.ytimg.com/vi/${item.id}/mqdefault.jpg`,
      });
    }
  }

  return found;
}

/**
 * Байти мініатюри, яку глядач бачить зараз.
 *
 * Адреса в YouTube стала, а картинка за нею змінюється, і кеш між нами й
 * YouTube може віддати вчорашню. Мітка в запиті просить свіжу — у гіршому разі
 * її проігнорують, і наступна перевірка побачить заміну.
 */
export async function lookBytes(url: string, signal?: AbortSignal): Promise<Uint8Array> {
  const target = new URL(url);
  target.searchParams.set("ycb", String(Date.now()));

  const res = await fetch(target, { signal });
  if (!res.ok) {
    throw new YouTubeError(`мініатюра відео не віддалась (${res.status})`, res.status);
  }
  return new Uint8Array(await res.arrayBuffer());
}
