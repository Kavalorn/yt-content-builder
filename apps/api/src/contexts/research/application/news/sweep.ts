import { config } from "../../../../platform/config";
import { settingsService } from "../../../settings/public-api";
import { channelIds } from "../../../publishing/public-api";
import { singleton } from "../../../../platform/singleton";
import { readSource } from "../../infrastructure/news/feeds";
import { sourceBase } from "../../domain/news/score";
import {
  addSource,
  closeInterruptedNewsSweeps,
  finishNewsSweep,
  followSource,
  getSource,
  lastNewsSweep,
  listFollowedSources,
  listSources,
  markSource,
  pruneStories,
  setSourceBase,
  sourceStories,
  startNewsSweep,
  upsertStories,
  type SourceKind,
} from "../../infrastructure/news/store";

/**
 * Обхід джерел.
 *
 * Квоти YouTube не витрачає взагалі — жодне з цих джерел не Data API, — тож
 * єдина його ціна це кілька запитів до чужих серверів. Через це й ходити можна
 * часто: новина живе годинами, і обхід раз на добу проґавив би саме той
 * проміжок, коли вона розганяється.
 *
 * Частота тут і є весь сенс. Скільки балів матеріал зібрав загалом, видно й з
 * першого разу; скільки він набирає ЗАРАЗ — тільки з різниці двох обходів. А
 * випередження, заради якого все будувалося, вимірюється годинами: між появою
 * на Hacker News і першим відео проходило чотири-вісім днів, і чим раніше в
 * цьому вікні ми дізнаємось, тим більше з нього лишається.
 *
 * Список джерел у кожного нашого каналу свій. Джерело, яке читають двоє, —
 * одне й те саме, і щойно прочитане для одного каналу не перечитується для
 * другого: новин від цього не побільшає, а чужий сервер помітить.
 */

export const windowDays = (): number => config.news?.windowDays ?? 7;

const everyHours = (): number => config.news?.sweepHours ?? 1;

/**
 * Скільки вважати джерело щойно прочитаним.
 *
 * Два канали з Hacker News в обох списках, обхід одного за іншим — і без
 * цього та сама сторінка читалась би двічі за хвилину.
 */
const FRESH_READ_MS = 10 * 60_000;

type SweepState = {
  running: boolean;
  owner: string | null;
  startedAt: number;
  done: number;
  total: number;
  source: string | null;
  timer: ReturnType<typeof setInterval> | null;
  ticking: boolean;
};

const state = singleton<SweepState>("news.sweep.v2", () => ({
  running: false,
  owner: null,
  startedAt: 0,
  done: 0,
  total: 0,
  source: null,
  timer: null,
  ticking: false,
}));

/** Як іде обхід джерел цього каналу. */
export const newsProgress = (owner: string) => {
  const mine = state.running && state.owner === owner;
  return {
    running: mine,
    startedAt: mine ? state.startedAt : 0,
    done: mine ? state.done : 0,
    total: mine ? state.total : 0,
    source: mine ? state.source : null,
  };
};

export type NewsSweepResult = {
  sources: number;
  stories: number;
  fresh: number;
  problems: string[];
};

export async function sweepNews(owner: string, reason: "hand" | "auto" = "hand"): Promise<NewsSweepResult> {
  if (state.running) {
    throw new Error(
      state.owner === owner ? "обхід уже йде" : "зараз обходяться джерела іншого каналу — спробуйте за хвилину",
    );
  }

  const sources = listFollowedSources(owner).filter((s) => s.enabled === 1);
  if (sources.length === 0) throw new Error("немає жодного ввімкненого джерела");

  const now = Date.now();
  const sweepId = startNewsSweep(owner, reason, now);

  Object.assign(state, {
    running: true,
    owner,
    startedAt: now,
    done: 0,
    total: sources.length,
    source: null,
  });

  const problems: string[] = [];
  let stories = 0;
  let fresh = 0;

  try {
    for (const source of sources) {
      state.source = source.title;

      // Щойно прочитане для іншого каналу — автоматичний обхід не читає вдруге:
      // матеріали вже в спільній стрічці, і цей канал їх побачить. Кнопка
      // читає завжди — її натискають саме тоді, коли хочуть свіже.
      const justRead = source.checkedAt !== null && now - source.checkedAt < FRESH_READ_MS;
      if (reason === "auto" && justRead && !source.error) {
        state.done += 1;
        continue;
      }

      try {
        const items = await readSource(source);
        stories += items.length;
        fresh += upsertStories(items, now);

        const base = sourceBase(sourceStories(source.id), now, source.kind);
        markSource(source.id, { ...base, error: null, at: now });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        markSource(source.id, {
          median: source.median,
          sample: source.sample,
          error: message,
          at: now,
        });
        problems.push(`${source.title}: ${message}`);
      }

      state.done += 1;
    }

    // Новини старіють швидко: за місяць вони вже не привід зняти відео, а
    // база під медіану джерела набирається за добу.
    pruneStories(now - 30 * 86_400_000);

    finishNewsSweep(sweepId, {
      sources: state.done,
      stories,
      fresh,
      error: problems.length ? problems.join("; ").slice(0, 500) : null,
    });

    return { sources: state.done, stories, fresh, problems };
  } finally {
    state.running = false;
    state.owner = null;
    state.source = null;
  }
}

// ── розклад ─────────────────────────────────────────────────────────────────

const TICK_MS = 5 * 60_000;

export function nextNewsSweepAt(owner: string): number | null {
  const hours = everyHours();
  if (hours <= 0) return null;

  const last = lastNewsSweep(owner);
  if (!last) return Date.now();
  return last.startedAt + hours * 3_600_000;
}

/**
 * Обійти джерела всіх наших каналів, чия черга настала.
 *
 * Усіх, а не лише підключених: ключ YouTube новинам не потрібен, і
 * від'єднаний на тиждень канал не має повертатись до порожньої стрічки.
 * Список без каналу (власник порожній) теж ходить — поки каналу немає зовсім.
 */
async function tick() {
  if (state.ticking || state.running) return;
  state.ticking = true;
  try {
    const owners = channelIds();
    for (const owner of owners.length ? owners : [""]) {
      const at = nextNewsSweepAt(owner);
      if (at === null || Date.now() < at) continue;
      if (!listFollowedSources(owner).some((s) => s.enabled === 1)) continue;
      await sweepNews(owner, "auto").catch(() => {});
    }
  } finally {
    state.ticking = false;
  }
}

export function watchNews() {
  if (state.timer) return;
  rebaseSources();
  state.timer = setInterval(() => void tick(), TICK_MS);
  state.timer.unref?.();
}

/**
 * Перерахувати типове кожного джерела зі збереженого — без жодного запиту.
 *
 * Типове — похідне від збережених матеріалів, а правило, за яким воно
 * рахується, змінюється разом із версією: так зірки GitHub перейшли із суми на
 * темп. Без цього до першого обходу стрічка ділила б нові числа на старе
 * типове, і годину множники були б ні про що.
 */
function rebaseSources(now: number = Date.now()) {
  for (const source of listSources()) {
    setSourceBase(source.id, sourceBase(sourceStories(source.id), now, source.kind));
  }
}

// ── те, з чого починається стрічка ──────────────────────────────────────────

const SEEDED_KEY = "news_sources_seeded";

/**
 * Джерела за замовчуванням.
 *
 * Це не «приклади для наочності», а перевірені запитом із цієї машини: усі
 * четверо відповіли 200. Reddit сюди не потрапив саме тому, що відповів 403 —
 * і на JSON, і на RSS: без зареєстрованого OAuth-застосунку його не читати, а
 * джерело, яке завжди падає, гірше за його відсутність.
 *
 * GitHub заведено вимкненим: він корисний не всім нішам, а лише тим, де
 * інструменти, — і вмикається галочкою, коли це саме ваш випадок.
 */
export const DEFAULT_SOURCES: { id: string; kind: SourceKind; title: string; url?: string; on: boolean }[] = [
  // Головне джерело: єдине, що віддає й бали, і кількість коментарів, тобто
  // швидкість набору уваги, а не сам факт публікації.
  { id: "hn", kind: "hn", title: "Hacker News", on: true },
  // Те, що читають самі техножурналісти, — на пів кроку раніше за статті.
  { id: "techmeme", kind: "rss", title: "Techmeme", url: "https://www.techmeme.com/feed.xml", on: true },
  { id: "lobsters", kind: "lobsters", title: "Lobsters", on: true },
  { id: "github", kind: "github", title: "Нові репозиторії GitHub", url: "", on: false },
];

/**
 * Узяти в список каналу джерела за замовчуванням.
 *
 * Новий канал їх сам не отримує: це технічні джерела, а ніша в нього може бути
 * будь-яка, і стрічка про нові фреймворки в каналі про кулінарію — шум. Тому
 * кнопкою, коли це справді його ніша.
 */
export function addDefaultSources(owner: string): number {
  let added = 0;
  for (const source of DEFAULT_SOURCES) {
    if (!getSource(source.id)) {
      addSource({ id: source.id, kind: source.kind, title: source.title, url: source.url });
    }
    const before = listFollowedSources(owner).length;
    followSource(owner, source.id, source.on);
    if (listFollowedSources(owner).length > before) added += 1;
  }
  return added;
}

/**
 * Перший запуск на чистій базі — стрічка не порожня.
 *
 * Каналу тоді ще немає, тож список заводиться без власника: його забере
 * перший підключений канал, як і відео, заведені до нього.
 */
export function seedSources() {
  if (settingsService.get(SEEDED_KEY)) return;
  addDefaultSources(channelIds()[0] ?? "");
  settingsService.set(SEEDED_KEY, String(Date.now()));
}

export { closeInterruptedNewsSweeps };
