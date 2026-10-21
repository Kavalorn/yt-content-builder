import { Injectable } from "@nestjs/common";
import { HnSeries } from "../../../domain/news/hn-series";
import { HackerNewsApi, type HnHit } from "../../../infrastructure/news/hn/hacker-news.api";
import { HnRepository } from "../../../infrastructure/news/hn/hn.repository";
import { NewsRepository } from "../../../infrastructure/news/news.repository";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** До цього віку історію обходимо кожен раз: тут вирішується, злетить вона чи ні. */
const YOUNG_MS = 6 * HOUR;
/** Старші — рідше й лише живі: мертвих три чверті, і бали в них уже не змінюються. */
const OLDER_EVERY_MS = 15 * MINUTE;
const OLDER_MIN_SCORE = 3;
/** На цьому віці бали вважаємо підсумковими. Вікно старших — з запасом, щоб підсумок узявся зі свіжого заміру. */
const FINAL_MS = 48 * HOUR;
const TRACK_MS = 50 * HOUR;
/** Після цього заміри дозрілої історії проріджуються до сітки віку. */
const THIN_AFTER_MS = 7 * DAY;
const THIN_EVERY_MS = 6 * HOUR;
const THIN_BATCH = 500;
/** «/год» у стрічці для історій HN — приріст за стільки останніх хвилин. */
const TEMPO_MS = 30 * MINUTE;
/** Про стільки авторів питаємо за обхід — по запиту на кожного. */
const AUTHORS_PER_TICK = 20;
const AUTHOR_PARALLEL = 4;

/**
 * Збирач часових рядів Hacker News.
 *
 * Кожен виклик `tick` — обхід молодих історій (одним запитом до Algolia) і
 * рейтингу (одним запитом до офіційного API); раз на п'ятнадцять хвилин —
 * ще й старших. Свіжі бали й темп отримують і ті історії, що вже лежать у
 * стрічці «Статті». Потім підсумки на 48-й годині, карма нових авторів і
 * проріджування дозрілого.
 */
@Injectable()
export class HnCollectorService {
  private running = false;
  private olderAt = 0;
  private thinnedAt = 0;

  constructor(
    private readonly api: HackerNewsApi,
    private readonly hn: HnRepository,
    private readonly news: NewsRepository,
  ) {}

  get isRunning(): boolean {
    return this.running;
  }

  async tick(now = Date.now()): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      // Рейтинг не прочитався — місця лишаються тими, що були, а бали пишуться далі.
      const ranks = await this.api.ranks().catch(() => null);

      await this.pass("young", now - YOUNG_MS, now + MINUTE, 0, ranks, now);
      if (now - this.olderAt >= OLDER_EVERY_MS) {
        await this.pass("older", now - TRACK_MS, now - YOUNG_MS, OLDER_MIN_SCORE, ranks, now);
        this.olderAt = now;
      }

      this.hn.finalize(now - FINAL_MS, now);
      await this.checkAuthors(now);
      if (now - this.thinnedAt >= THIN_EVERY_MS) {
        this.thin(now);
        this.thinnedAt = now;
      }
    } finally {
      this.running = false;
    }
  }

  private async pass(
    kind: "young" | "older",
    createdFrom: number,
    createdTo: number,
    minScore: number,
    ranks: ReadonlyMap<number, number> | null,
    now: number,
  ): Promise<void> {
    const tick = { at: now, kind, createdFrom, createdTo, minScore, ranked: ranks !== null };
    let hits: HnHit[];
    try {
      hits = await this.api.stories(createdFrom, createdTo, minScore);
      this.hn.record(hits, ranks, now);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.hn.logTick({ ...tick, items: 0, error: message.slice(0, 300) });
      return;
    }
    this.hn.logTick({ ...tick, items: hits.length, error: null });

    // Заміри вже записані: збій тут не робить обхід невдалим, а стрічку
    // однаково оновить годинний обхід.
    try {
      this.refreshFeed(hits, now);
    } catch {
      /* див. вище */
    }
  }

  /**
   * Бали й коментарі — тим історіям, що вже лежать у стрічці «Статті»: вона
   * читає HN раз на годину, а збирач — кожні дві хвилини. Темп «/год» —
   * приріст за останні пів години, з ряду збирача. Якщо пів години тому
   * історію ніхто не бачив (збирач щойно запустився, сервер стояв), темп
   * рахується від попереднього заміру стрічки.
   */
  private refreshFeed(hits: readonly HnHit[], now: number): void {
    if (hits.length === 0) return;
    const before = now - TEMPO_MS;
    const past = this.hn.lastBefore(
      hits.map((h) => h.id),
      before,
    );
    const ticks = this.hn.ticks(before - HOUR);
    this.news.refreshScores(
      hits.map((hit) => {
        const known = past.get(hit.id);
        const score = known?.sample ? HnSeries.scoreAt([known.sample], ticks, known.createdAt, before) : null;
        return {
          id: `hn:${hit.id}`,
          score: hit.score,
          comments: hit.comments,
          prev: score === null ? null : { score, at: before },
        };
      }),
      now,
    );
  }

  /** Карма й вік акаунта — по запиту на автора; не відповів — спитаємо наступного разу. */
  private async checkAuthors(now: number): Promise<void> {
    const authors = this.hn.authorsToCheck(AUTHORS_PER_TICK);
    for (let i = 0; i < authors.length; i += AUTHOR_PARALLEL) {
      await Promise.all(
        authors.slice(i, i + AUTHOR_PARALLEL).map(async (author) => {
          try {
            this.hn.setAuthor(author, await this.api.author(author), now);
          } catch {
            /* мережа — повторимо на наступному обході */
          }
        }),
      );
    }
  }

  private thin(now: number): void {
    for (const item of this.hn.toThin(now - THIN_AFTER_MS, THIN_BATCH)) {
      this.hn.keepSamples(item.id, HnSeries.keep(this.hn.samplesOf(item.id), item.createdAt));
    }
  }
}
