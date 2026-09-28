import { Injectable } from "@nestjs/common";
import type {
  InterestBoard,
  InterestLookup,
  InterestNiche,
  InterestSeries,
  InterestTopic,
  TopicMark,
} from "@ycb/contracts";
import { Interest } from "../../domain/interest/interest";
import { TopicMatch } from "../../domain/interest/topic-match";
import { TrendScoring } from "../../domain/trends/score";
import { InterestRepository, seriesOf, type SeriesKey, type TopicRow } from "../../infrastructure/interest/interest.repository";
import { articleUrl, WikipediaSource } from "../../infrastructure/interest/wikipedia.source";
import { TrendRepository } from "../../infrastructure/trends/trend.repository";
import { TrendConfig } from "../trends/trend.config";
import { InterestRefreshService, type RefreshResult } from "./interest-refresh.service";

/** Скільки тижнів можна показати. Типово — рік: видно і сезон, і свіжий поворот. */
export const INTEREST_WEEKS = [13, 26, 52, 104] as const;
const DEFAULT_WEEKS = 52;

/** Більше тем графік і список уже не тримають — це вже не спостереження, а каталог. */
const MAX_TOPICS = 30;
const MAX_TITLE = 60;

/** За скільки днів дивитись, як тема заходить у ніші. */
const NICHE_DAYS = 60;

const DAY_MS = 86_400_000;

/** Тема з готовим шаблоном пошуку — для позначок на дошці відео. */
export type TopicMarker = { mark: TopicMark; pattern: RegExp };

const sourceUrl = (key: SeriesKey): string => {
  switch (key.source) {
    case "wiki":
      return articleUrl(key.key);
    case "hn":
      return `https://hn.algolia.com/?query=${encodeURIComponent(`"${key.key}"`)}&type=story&sort=byDate`;
  }
};

/**
 * Інтерес до тем нашого каналу: чи росте те, про що ми думаємо знімати.
 *
 * Дошка рахується щоразу з точок у базі, як і дошка відео: мережа тут лише у
 * фоні й на кнопці. Джерела не зводяться в одне число — кожне відповідає на
 * своє питання: Вікіпедія — скільки людей шукали, Hacker News — скільки
 * говорили розробники.
 */
@Injectable()
export class InterestService {
  constructor(
    private readonly interest: InterestRepository,
    private readonly refresher: InterestRefreshService,
    private readonly trends: TrendRepository,
    private readonly wiki: WikipediaSource,
  ) {}

  board(owner: string, weeks: number = DEFAULT_WEEKS, now: number = Date.now()): InterestBoard {
    const span = (INTEREST_WEEKS as readonly number[]).includes(weeks) ? weeks : DEFAULT_WEEKS;
    const end = Interest.lastFullDay(now);
    const niche = this.nicheVideos(owner, now);

    const topics = this.interest
      .topics(owner)
      .map((row) => this.toTopic(row, span, end, niche))
      .sort((a, b) => Interest.rank(a.lead, b.lead) || a.title.localeCompare(b.title, "uk"));

    return { topics, weeks: span, end: end * DAY_MS, refreshing: this.refresher.isRunning, limit: MAX_TOPICS };
  }

  /** Позначки для дошки відео: лише теми, у яких є шаблон пошуку. */
  markers(owner: string, now: number = Date.now()): TopicMarker[] {
    const end = Interest.lastFullDay(now);
    return this.interest.topics(owner).flatMap((row) => {
      const pattern = TopicMatch.pattern(row.title);
      if (!pattern) return [];
      // П'ять тижнів — останній і чотири бази: більше для зміни не треба.
      const lead = Interest.lead(this.readSeries(row, 5, end));
      return [
        {
          pattern,
          mark: {
            id: row.id,
            title: row.title,
            source: lead?.source ?? null,
            change: lead?.change ?? null,
            rising: lead?.rising ?? false,
            falling: lead?.falling ?? false,
          },
        },
      ];
    });
  }

  /** Кандидати для нової теми: статті, серед яких людина обере свою. */
  async lookup(query: string): Promise<InterestLookup> {
    const q = query.trim();
    if (!q) throw new Error("вкажіть тему");

    const problems: string[] = [];
    const wiki = await this.wiki.search(q).catch((error: unknown) => {
      problems.push(error instanceof Error ? error.message : String(error));
      return [];
    });
    return { query: q, wiki, problems };
  }

  /**
   * Нова тема — одразу з історією: ряди дочитуються до відповіді, інакше перший
   * погляд на тему був би порожнім графіком.
   *
   * Стаття звіряється до запису: хибна назва мовчки дала б нулі, які читались
   * би як «інтересу немає».
   */
  async add(owner: string, input: { title?: unknown; wiki?: unknown }): Promise<InterestTopic> {
    const title = typeof input.title === "string" ? input.title.trim().replace(/\s+/g, " ") : "";
    if (title.length < 2) throw new Error("вкажіть тему — хоча б два символи");
    if (title.length > MAX_TITLE) throw new Error(`тема задовга — до ${MAX_TITLE} символів`);

    const existing = this.interest.topics(owner);
    if (existing.length >= MAX_TOPICS) throw new Error(`тем уже ${MAX_TOPICS} — приберіть якусь, перш ніж додавати`);
    if (existing.some((t) => t.title.toLowerCase() === title.toLowerCase())) throw new Error(`тема «${title}» уже є`);

    const wikiRaw = typeof input.wiki === "string" ? input.wiki.trim() : "";
    const wiki = wikiRaw ? await this.wiki.resolve(wikiRaw) : null;

    const row = this.interest.addTopic(owner, { title, wiki });
    await this.refresher.refresh(seriesOf(row));
    const now = Date.now();
    return this.toTopic(row, DEFAULT_WEEKS, Interest.lastFullDay(now), this.nicheVideos(owner, now));
  }

  remove(owner: string, id: number) {
    this.interest.removeTopic(owner, id);
  }

  /** Перечитати ряди тем цього каналу просто зараз, не чекаючи фону. */
  refresh(owner: string): Promise<RefreshResult> {
    const keys: SeriesKey[] = [];
    for (const key of this.interest.topics(owner).flatMap(seriesOf)) {
      if (!keys.some((k) => k.source === key.source && k.key === key.key)) keys.push(key);
    }
    return this.refresher.refresh(keys, { force: true });
  }

  private readSeries(row: TopicRow, weeks: number, end: number): InterestSeries[] {
    const fromDay = end - weeks * 7 + 1;
    return seriesOf(row).map((key) => {
      const state = this.interest.series(key);
      const weekly = Interest.weekly(this.interest.points(key, fromDay), end, weeks);
      return {
        source: key.source,
        key: key.key,
        url: sourceUrl(key),
        weekly,
        ...Interest.momentum(key.source, weekly),
        checkedAt: state?.checkedAt ?? null,
        error: state?.error ?? null,
      };
    });
  }

  private toTopic(row: TopicRow, weeks: number, end: number, videos: NicheVideo[]): InterestTopic {
    const series = this.readSeries(row, weeks, end);
    const lead = Interest.lead(series);
    return {
      id: row.id,
      title: row.title,
      addedAt: row.addedAt,
      series,
      lead: lead && { source: lead.source, change: lead.change, rising: lead.rising, falling: lead.falling },
      niche: InterestService.niche(row.title, videos),
    };
  }

  /**
   * Як тема заходить у ніші: скільки відео про неї вийшло в конкурентів і в
   * скільки медіан свого каналу вони типово набирають.
   *
   * Це з дошки відео, без мережі. Шортси й прибране людиною не рахуються — як
   * і на самій дошці.
   */
  private static niche(title: string, videos: NicheVideo[]): InterestNiche {
    const pattern = TopicMatch.pattern(title);
    const matched = pattern ? videos.filter((v) => pattern.test(v.title)) : [];
    const outliers = matched.map((v) => v.outlier).filter((o): o is number => o !== null);
    const top = matched.reduce<NicheVideo | null>(
      (best, v) => (best === null || (v.outlier ?? -1) > (best.outlier ?? -1) ? v : best),
      null,
    );
    return {
      days: NICHE_DAYS,
      videos: matched.length,
      median: TrendScoring.median(outliers),
      top: top && { id: top.id, title: top.title, url: top.url, outlier: top.outlier },
    };
  }

  private nicheVideos(owner: string, now: number): NicheVideo[] {
    const channels = new Map(this.trends.followed(owner).map((c) => [c.id, c]));
    const shortMaxSec = TrendConfig.shortMaxSec();
    return this.trends.freshVideos(owner, now - NICHE_DAYS * DAY_MS).flatMap((row) => {
      const channel = channels.get(row.channelId);
      if (!channel) return [];
      const v = TrendScoring.score(row, channel, { now, shortMaxSec });
      return v.hidden || v.isShort ? [] : [{ id: v.id, title: v.title, url: v.url, outlier: v.outlier }];
    });
  }
}

type NicheVideo = { id: string; title: string; url: string; outlier: number | null };
