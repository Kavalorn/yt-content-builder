import { config } from "../../../../platform/config";
import { singleton } from "../../../../platform/singleton";
import {
  affordableFor,
  channelBrief,
  liveChannels,
  quotaOfChannel,
  recentUploads,
  videoFacts,
  YouTubeError,
} from "../../../publishing/public-api";
import { channelBase } from "../../domain/trends/score";
import {
  addChannel,
  channelVideos,
  finishSweep,
  lastSweep,
  listFollowed,
  markChannel,
  pruneVideos,
  startSweep,
  upsertVideos,
  type FollowedRow,
} from "../../infrastructure/trends/store";

/**
 * Обхід ніші: пройти по всіх каналах списку й забрати їхні свіжі завантаження.
 *
 * Уся вартість цієї затії — тут, і вона свідомо мізерна: два запити на канал,
 * по одиниці кожен. Сорок каналів — вісімдесят одиниць, тобто відсоток доби;
 * шість публікацій, заради яких квота й існує, лишаються недоторканими. Для
 * порівняння: один `search.list` коштує сотню й віддає менше.
 *
 * Регулярність тут не про свіжість, а про ШВИДКІСТЬ. Скільки відео набрало за
 * весь час, YouTube скаже й з першого разу; скільки воно набирає ЗАРАЗ — не
 * скаже ніколи, це різниця між двома обходами. Тому обхід має сенс щодня,
 * навіть коли нового нічого не вийшло.
 *
 * Список у кожного нашого каналу свій, і обходиться він від імені цього
 * каналу — його ключем і коштом квоти його проєкту.
 */

/** Скільки коштує один канал в обході: плейлист завантажень плюс статистика. */
export const CHANNEL_COST = 2;

/** Раз на стільки днів перепитуємо саму картку каналу: назву, ручку, підписників. */
const REFRESH_DAYS = 7;

type SweepState = {
  running: boolean;
  /** Чий список зараз обходимо. */
  owner: string | null;
  startedAt: number;
  done: number;
  total: number;
  /** Канал, який зараз обходимо, — щоб було видно, що воно рухається. */
  channel: string | null;
  timer: ReturnType<typeof setInterval> | null;
  /** Автоматичний прохід по всіх наших каналах іде — другий не починати. */
  ticking: boolean;
};

// Обхід один на процес: два одночасні подвоїли б витрату квоти й почали б
// битись за ті самі рядки каталогу.
const state = singleton<SweepState>("trends.sweep.v2", () => ({
  running: false,
  owner: null,
  startedAt: 0,
  done: 0,
  total: 0,
  channel: null,
  timer: null,
  ticking: false,
}));

/** Як іде обхід списку цього каналу. Обхід списку іншого каналу тут не видно. */
export const sweepProgress = (owner: string) => {
  const mine = state.running && state.owner === owner;
  return {
    running: mine,
    startedAt: mine ? state.startedAt : 0,
    done: mine ? state.done : 0,
    total: mine ? state.total : 0,
    channel: mine ? state.channel : null,
  };
};

export type SweepResult = {
  channels: number;
  videos: number;
  fresh: number;
  units: number;
  problems: string[];
};

/** Скільки одиниць квоти забере наступний обхід — рахуємо до того, як питати дозвіл. */
export function sweepCost(owner: string): number {
  return listFollowed(owner).filter((c) => c.enabled === 1).length * CHANNEL_COST;
}

class SweepError extends Error {}

async function walk(
  owner: string,
  channel: FollowedRow,
  now: number,
): Promise<{ videos: number; fresh: number }> {
  // Картку каналу перепитуємо рідко: назва змінюється раз на рік, а одиниця
  // щодня на кожен канал — це вже третина вартості всього обходу.
  const stale = !channel.checkedAt || now - channel.checkedAt > REFRESH_DAYS * 86_400_000;
  if (stale) {
    const brief = await channelBrief(channel.id, undefined, {
      note: "оновлення каналу трендів",
      channel: owner,
    });
    if (brief) addChannel(brief);
  }

  const ids = await recentUploads(channel.uploads, undefined, { note: "обхід трендів", channel: owner });
  const facts = await videoFacts(ids, undefined, { note: "обхід трендів", channel: owner });
  const fresh = upsertVideos(facts, now);

  const base = channelBase(channelVideos(channel.id), now, matureDays());
  markChannel(channel.id, { ...base, error: null, at: now });

  return { videos: facts.length, fresh };
}

export const windowDays = (): number => config.trends?.windowDays ?? 14;
export const matureDays = (): number => config.trends?.matureDays ?? 21;
export const shortMaxSec = (): number => config.trends?.shortMaxSec ?? 90;

/**
 * Пройти списком нашого каналу.
 *
 * Помилка на одному каналі не спиняє решту: канал могли перейменувати,
 * прибрати або закрити, і це не привід лишатись без дошки. Виняток один —
 * вичерпана квота: після неї наступні запити не виконаються все одно, а
 * позначку про відмову вже поставила сама книга витрат.
 */
export async function sweep(owner: string, reason: "hand" | "auto" = "hand"): Promise<SweepResult> {
  if (state.running) {
    throw new SweepError(
      state.owner === owner ? "обхід уже йде" : "зараз обходиться список іншого каналу — спробуйте за хвилину",
    );
  }
  // Ключем самого каналу: квота його проєкту, і відмова — теж його.
  if (!liveChannels().includes(owner)) {
    throw new SweepError("канал не підключено — обхід іде його ключем і його квотою");
  }

  const channels = listFollowed(owner).filter((c) => c.enabled === 1);
  if (channels.length === 0) throw new SweepError("у списку немає жодного каналу");

  const cost = channels.length * CHANNEL_COST;
  if (!affordableFor(owner, cost)) {
    throw new SweepError(
      `на обхід треба ${cost} одиниць квоти, а лишок бережеться під публікацію`,
    );
  }

  const now = Date.now();
  const before = quotaOfChannel(owner).spent;
  const sweepId = startSweep(owner, reason, now);

  Object.assign(state, {
    running: true,
    owner,
    startedAt: now,
    done: 0,
    total: channels.length,
    channel: null,
  });

  const problems: string[] = [];
  let videos = 0;
  let fresh = 0;
  let stopped: string | null = null;

  try {
    for (const channel of channels) {
      state.channel = channel.title;

      try {
        const walked = await walk(owner, channel, now);
        videos += walked.videos;
        fresh += walked.fresh;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        markChannel(channel.id, { median: channel.median, sample: channel.sample, error: message, at: now });
        problems.push(`${channel.title}: ${message}`);

        if (error instanceof YouTubeError && error.reason === "quotaExceeded") {
          stopped = "квота скінчилась посеред обходу";
          break;
        }
      }

      state.done += 1;
    }

    // Дуже старе тримати нема сенсу: у вікно воно не потрапляє, а медіана
    // рахується по останніх завантаженнях каналу, і їх стільки не буває.
    pruneVideos(now - 730 * 86_400_000);

    const units = quotaOfChannel(owner).spent - before;
    finishSweep(sweepId, {
      channels: state.done,
      videos,
      fresh,
      units,
      error: stopped ?? (problems.length ? problems.join("; ").slice(0, 500) : null),
    });

    return { channels: state.done, videos, fresh, units, problems };
  } finally {
    state.running = false;
    state.owner = null;
    state.channel = null;
  }
}

// ── сам собі розклад ────────────────────────────────────────────────────────

/** Як часто перевіряти, чи не час іти. Сам обхід від цього не залежить. */
const TICK_MS = 10 * 60_000;

const everyHours = (): number => config.trends?.sweepHours ?? 0;

/** Коли піде наступний автоматичний обхід списку цього каналу. `null` — автоматичного немає. */
export function nextSweepAt(owner: string): number | null {
  const hours = everyHours();
  if (hours <= 0) return null;

  const last = lastSweep(owner);
  if (!last) return Date.now();
  return last.startedAt + hours * 3_600_000;
}

/**
 * Обійти списки всіх живих каналів, чия черга настала, — по одному.
 *
 * Мовчазна відмова тут доречна: причини — «список порожній», «квота бережеться
 * під публікацію» — не події, а стан речей, і писати про них у журнал раз на
 * десять хвилин немає сенсу. Людина побачить їх на самій дошці, коли відкриє.
 */
async function tick() {
  if (state.ticking || state.running) return;
  state.ticking = true;
  try {
    for (const owner of liveChannels()) {
      const at = nextSweepAt(owner);
      if (at === null || Date.now() < at) continue;
      if (!listFollowed(owner).some((c) => c.enabled === 1)) continue;
      await sweep(owner, "auto").catch(() => {});
    }
  } finally {
    state.ticking = false;
  }
}

export function watchTrends() {
  if (state.timer) return;
  state.timer = setInterval(() => void tick(), TICK_MS);
  state.timer.unref?.();
}
