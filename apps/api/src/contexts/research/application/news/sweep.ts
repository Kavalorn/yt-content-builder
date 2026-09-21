import { config } from "../../../../platform/config";
import { settingsService } from "../../../settings/public-api";
import { singleton } from "../../../../platform/singleton";
import { readSource } from "../../infrastructure/news/feeds";
import { sourceBase } from "../../domain/news/score";
import {
  addSource,
  closeInterruptedNewsSweeps,
  finishNewsSweep,
  lastNewsSweep,
  listSources,
  markSource,
  pruneStories,
  setSourceEnabled,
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
 */

export const windowDays = (): number => config.news?.windowDays ?? 7;

const everyHours = (): number => config.news?.sweepHours ?? 1;

type SweepState = {
  running: boolean;
  startedAt: number;
  done: number;
  total: number;
  source: string | null;
  timer: ReturnType<typeof setInterval> | null;
};

const state = singleton<SweepState>("news.sweep.v1", () => ({
  running: false,
  startedAt: 0,
  done: 0,
  total: 0,
  source: null,
  timer: null,
}));

export const newsProgress = () => ({
  running: state.running,
  startedAt: state.startedAt,
  done: state.done,
  total: state.total,
  source: state.source,
});

export type NewsSweepResult = {
  sources: number;
  stories: number;
  fresh: number;
  problems: string[];
};

export async function sweepNews(reason: "hand" | "auto" = "hand"): Promise<NewsSweepResult> {
  if (state.running) throw new Error("обхід уже йде");

  const sources = listSources().filter((s) => s.enabled === 1);
  if (sources.length === 0) throw new Error("немає жодного ввімкненого джерела");

  const now = Date.now();
  const sweepId = startNewsSweep(reason, now);

  Object.assign(state, {
    running: true,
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

      try {
        const items = await readSource(source);
        stories += items.length;
        fresh += upsertStories(items, now);

        const base = sourceBase(sourceStories(source.id), now);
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
    state.source = null;
  }
}

// ── розклад ─────────────────────────────────────────────────────────────────

const TICK_MS = 5 * 60_000;

export function nextNewsSweepAt(): number | null {
  const hours = everyHours();
  if (hours <= 0) return null;

  const last = lastNewsSweep();
  if (!last) return Date.now();
  return last.startedAt + hours * 3_600_000;
}

function tick() {
  const at = nextNewsSweepAt();
  if (at === null || Date.now() < at || state.running) return;
  void sweepNews("auto").catch(() => {});
}

export function watchNews() {
  if (state.timer) return;
  state.timer = setInterval(tick, TICK_MS);
  state.timer.unref?.();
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
const DEFAULTS: { id: string; kind: SourceKind; title: string; url?: string; on: boolean }[] = [
  // Головне джерело: єдине, що віддає й бали, і кількість коментарів, тобто
  // швидкість набору уваги, а не сам факт публікації.
  { id: "hn", kind: "hn", title: "Hacker News", on: true },
  // Те, що читають самі техножурналісти, — на пів кроку раніше за статті.
  { id: "techmeme", kind: "rss", title: "Techmeme", url: "https://www.techmeme.com/feed.xml", on: true },
  { id: "lobsters", kind: "lobsters", title: "Lobsters", on: true },
  { id: "github", kind: "github", title: "Нові репозиторії GitHub", url: "", on: false },
];

export function seedSources() {
  if (settingsService.get(SEEDED_KEY)) return;

  for (const source of DEFAULTS) {
    addSource({ id: source.id, kind: source.kind, title: source.title, url: source.url });
    if (!source.on) setSourceEnabled(source.id, false);
  }

  settingsService.set(SEEDED_KEY, String(Date.now()));
}

export { closeInterruptedNewsSweeps };
