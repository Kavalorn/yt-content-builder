import { config } from "../../../../platform/config";
import { affordable, quotaState } from "../../../publishing/public-api";
import { singleton } from "../../../../platform/singleton";
import {
  channelBrief,
  hasLiveChannel,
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
  listChannels,
  markChannel,
  pruneVideos,
  startSweep,
  upsertVideos,
  type ChannelRow,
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
 */

/** Скільки коштує один канал в обході: плейлист завантажень плюс статистика. */
export const CHANNEL_COST = 2;

/** Раз на стільки днів перепитуємо саму картку каналу: назву, ручку, підписників. */
const REFRESH_DAYS = 7;

type SweepState = {
  running: boolean;
  startedAt: number;
  done: number;
  total: number;
  /** Канал, який зараз обходимо, — щоб було видно, що воно рухається. */
  channel: string | null;
  timer: ReturnType<typeof setInterval> | null;
};

// Обхід один на процес: два одночасні подвоїли б витрату квоти й почали б
// битись за той самий рядок історії.
const state = singleton<SweepState>("trends.sweep.v1", () => ({
  running: false,
  startedAt: 0,
  done: 0,
  total: 0,
  channel: null,
  timer: null,
}));

export const sweepProgress = () => ({
  running: state.running,
  startedAt: state.startedAt,
  done: state.done,
  total: state.total,
  channel: state.channel,
});

export type SweepResult = {
  channels: number;
  videos: number;
  fresh: number;
  units: number;
  problems: string[];
};

/** Скільки одиниць квоти забере наступний обхід — рахуємо до того, як питати дозвіл. */
export function sweepCost(): number {
  return listChannels().filter((c) => c.enabled === 1).length * CHANNEL_COST;
}

class SweepError extends Error {}

async function walk(channel: ChannelRow, now: number): Promise<{ videos: number; fresh: number }> {
  // Картку каналу перепитуємо рідко: назва змінюється раз на рік, а одиниця
  // щодня на кожен канал — це вже третина вартості всього обходу.
  const stale = !channel.checkedAt || now - channel.checkedAt > REFRESH_DAYS * 86_400_000;
  if (stale) {
    const brief = await channelBrief(channel.id);
    if (brief) addChannel(brief);
  }

  const ids = await recentUploads(channel.uploads);
  const facts = await videoFacts(ids);
  const fresh = upsertVideos(facts, now);

  const base = channelBase(channelVideos(channel.id), now, matureDays());
  markChannel(channel.id, { ...base, error: null, at: now });

  return { videos: facts.length, fresh };
}

export const windowDays = (): number => config.trends?.windowDays ?? 14;
export const matureDays = (): number => config.trends?.matureDays ?? 21;
export const shortMaxSec = (): number => config.trends?.shortMaxSec ?? 90;

/**
 * Пройти списком.
 *
 * Помилка на одному каналі не спиняє решту: канал могли перейменувати,
 * прибрати або закрити, і це не привід лишатись без дошки. Виняток один —
 * вичерпана квота: після неї наступні запити не виконаються все одно, а
 * позначку про відмову вже поставила сама книга витрат.
 */
export async function sweep(reason: "hand" | "auto" = "hand"): Promise<SweepResult> {
  if (state.running) throw new SweepError("обхід уже йде");
  // Ключем будь-якого живого каналу: чужі канали публічні, і їх бачить кожен.
  if (!hasLiveChannel()) throw new SweepError("канал не підключено — обхід іде тим самим ключем");

  const channels = listChannels().filter((c) => c.enabled === 1);
  if (channels.length === 0) throw new SweepError("у списку немає жодного каналу");

  const cost = channels.length * CHANNEL_COST;
  if (!affordable(cost)) {
    throw new SweepError(
      `на обхід треба ${cost} одиниць квоти, а лишок бережеться під публікацію`,
    );
  }

  const now = Date.now();
  const before = quotaState().spent;
  const sweepId = startSweep(reason, now);

  Object.assign(state, {
    running: true,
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
        const walked = await walk(channel, now);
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

    const units = quotaState().spent - before;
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
    state.channel = null;
  }
}

// ── сам собі розклад ────────────────────────────────────────────────────────

/** Як часто перевіряти, чи не час іти. Сам обхід від цього не залежить. */
const TICK_MS = 10 * 60_000;

const everyHours = (): number => config.trends?.sweepHours ?? 0;

/** Коли піде наступний автоматичний обхід. `null` — автоматичного немає. */
export function nextSweepAt(): number | null {
  const hours = everyHours();
  if (hours <= 0) return null;

  const last = lastSweep();
  if (!last) return Date.now();
  return last.startedAt + hours * 3_600_000;
}

function tick() {
  const at = nextSweepAt();
  if (at === null || Date.now() < at) return;
  if (state.running) return;

  // Мовчазна відмова тут доречна: причини — «канал не підключено», «список
  // порожній», «квота бережеться під публікацію» — не події, а стан речей, і
  // писати про них у журнал раз на десять хвилин немає сенсу. Людина побачить
  // їх на самій дошці, коли відкриє.
  void sweep("auto").catch(() => {});
}

export function watchTrends() {
  if (state.timer) return;
  state.timer = setInterval(tick, TICK_MS);
  state.timer.unref?.();
}
