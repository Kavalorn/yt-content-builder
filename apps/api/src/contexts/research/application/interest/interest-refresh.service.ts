import { Injectable } from "@nestjs/common";
import { Interest, type InterestSource } from "../../domain/interest/interest";
import type { SourceRead } from "../../infrastructure/interest/interest-http";
import { HackerNewsSource } from "../../infrastructure/interest/hacker-news.source";
import { InterestRepository, type SeriesKey } from "../../infrastructure/interest/interest.repository";
import { WikipediaSource } from "../../infrastructure/interest/wikipedia.source";

/** Два роки: досить, щоб побачити сезон і відрізнити хвилю від нового рівня. */
export const HISTORY_DAYS = 730;

/** Джерела рахують добу раз на добу — частіше питати нема про що. */
const STALE_MS = 12 * 3_600_000;

/**
 * Скільки останніх діб перечитувати щоразу.
 *
 * Бали на Hacker News доростають тижнями, вчорашні перегляди Вікіпедії — ще
 * добу-дві. Старіше вже не змінюється.
 */
const TAIL_DAYS: Record<InterestSource, number> = { wiki: 10, hn: 21 };

export type RefreshResult = { read: number; failed: string[] };

/**
 * Читання рядів із джерел.
 *
 * Черга одна на процес: фон і кнопка «оновити», запущені разом, інакше
 * прочитали б те саме двічі й записали б навперегони. Ключа й квоти тут
 * немає — обидва джерела відкриті, — тож обмеження одне: не смикати їх
 * частіше, ніж вони оновлюються.
 */
@Injectable()
export class InterestRefreshService {
  private queue: Promise<unknown> = Promise.resolve();
  private pending = 0;

  constructor(
    private readonly interest: InterestRepository,
    private readonly wiki: WikipediaSource,
    private readonly hn: HackerNewsSource,
  ) {}

  get isRunning(): boolean {
    return this.pending > 0;
  }

  /** `force` — не дивитись, коли читали востаннє: кнопка просить саме зараз. */
  refresh(keys: SeriesKey[], opts: { force?: boolean } = {}): Promise<RefreshResult> {
    this.pending += 1;
    const run = this.queue.then(() => this.readAll(keys, opts.force ?? false));
    this.queue = run.catch(() => {}).finally(() => {
      this.pending -= 1;
    });
    return run;
  }

  private async readAll(keys: SeriesKey[], force: boolean): Promise<RefreshResult> {
    const result: RefreshResult = { read: 0, failed: [] };
    for (const key of keys) {
      const now = Date.now();
      const series = this.interest.series(key);
      if (!force && series?.checkedAt && now - series.checkedAt < STALE_MS) continue;

      const to = Interest.lastFullDay(now);
      const oldest = to - HISTORY_DAYS + 1;
      // Ряд, який уже читали, дочитується з хвоста — разом із усім, що пропустили,
      // поки сервер стояв. Новий — на всю глибину.
      const from =
        series?.fromDay !== null && series?.fromDay !== undefined && series.toDay !== null
          ? Math.max(oldest, series.fromDay, series.toDay - TAIL_DAYS[key.source] + 1)
          : oldest;
      if (from > to) continue;

      try {
        this.interest.saveRead(key, from, await this.read(key, from, to), now);
        result.read += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.interest.markFailed(key, message, now);
        result.failed.push(`${key.key}: ${message}`);
      }
    }
    return result;
  }

  private read(key: SeriesKey, from: number, to: number): Promise<SourceRead> {
    switch (key.source) {
      case "wiki":
        return this.wiki.read(key.key, from, to);
      case "hn":
        return this.hn.read(key.key, from, to);
    }
  }
}
