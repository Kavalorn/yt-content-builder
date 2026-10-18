import { Injectable } from "@nestjs/common";
import type { NewsSource } from "@ycb/contracts";
import { ChannelCatalog } from "../../../publishing/public-api";
import { SettingsService } from "../../../settings/public-api";
import { RssFeed } from "../../infrastructure/news/feeds/rss.feed";
import { NewsRepository, type FollowedSource, type SourceKind } from "../../infrastructure/news/news.repository";

const SEEDED_KEY = "news_sources_seeded";
const MAX_TITLE = 60;
const MAX_ID = 120;

type DefaultSource = { id: string; kind: SourceKind; title: string; url?: string; on: boolean };

/**
 * Перевірені запитом із цієї машини. GitHub вимкнений: він корисний лише нішам
 * про інструменти.
 */
export const DEFAULT_SOURCES: DefaultSource[] = [
  { id: "hn", kind: "hn", title: "Hacker News", on: true },
  { id: "techmeme", kind: "rss", title: "Techmeme", url: "https://www.techmeme.com/feed.xml", on: true },
  { id: "lobsters", kind: "lobsters", title: "Lobsters", on: true },
  { id: "github", kind: "github", title: "Нові репозиторії GitHub", url: "", on: false },
];

/** Список джерел і приховане в стрічці нашого каналу. */
@Injectable()
export class NewsSourcesService {
  constructor(
    private readonly news: NewsRepository,
    private readonly rss: RssFeed,
    private readonly settings: SettingsService,
    private readonly channels: ChannelCatalog,
  ) {}

  list(owner: string, fresh: Map<string, number> = new Map()): NewsSource[] {
    return this.news.followedSources(owner).map((s) => NewsSourcesService.toWire(s, fresh.get(s.id) ?? 0));
  }

  /**
   * Стрічка перевіряється одразу: адреса блогу й адреса його стрічки — різні
   * речі, і краще сказати про це зараз, ніж щогодини падати.
   */
  async addFeed(owner: string, url: string): Promise<NewsSource> {
    const trimmed = url.trim();
    if (!trimmed) throw new Error("вкажіть адресу RSS або Atom");

    let parsed: URL;
    try {
      parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    } catch {
      throw new Error("це не схоже на адресу");
    }

    const probe = await this.rss.probe(parsed.toString());
    // Id з адреси переживає перейменування стрічки й повторне додавання.
    const id = `rss:${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, "").slice(0, MAX_ID);
    // arXiv підставляє в назву весь запит.
    const title = probe.title.length > MAX_TITLE ? `${probe.title.slice(0, MAX_TITLE - 3)}…` : probe.title;

    this.news.addSource({ id, kind: "rss", title, url: parsed.toString() });
    this.news.followSource(owner, id);
    return this.list(owner).find((s) => s.id === id)!;
  }

  /** Технічні стрічки новий канал сам не отримує: ніша в нього може бути будь-яка. */
  addDefaults(owner: string): number {
    let added = 0;
    for (const source of DEFAULT_SOURCES) {
      if (!this.news.source(source.id)) {
        this.news.addSource({ id: source.id, kind: source.kind, title: source.title, url: source.url });
      }
      const before = this.news.followedSources(owner).length;
      this.news.followSource(owner, source.id, source.on);
      if (this.news.followedSources(owner).length > before) added += 1;
    }
    return added;
  }

  /** Чиста база — стрічка не порожня; без каналу список забере перший підключений. */
  seed(): void {
    if (this.settings.get(SEEDED_KEY)) return;
    this.addDefaults(this.channels.ids()[0] ?? "");
    this.settings.set(SEEDED_KEY, String(Date.now()));
  }

  drop(owner: string, id: string): void {
    this.news.unfollowSource(owner, id);
  }

  toggle(owner: string, id: string, enabled: boolean): void {
    this.news.setSourceEnabled(owner, id, enabled);
  }

  /** Дзвіночок: нове з джерела — у підписки. */
  setNotify(owner: string, id: string, on: boolean): void {
    this.news.setSourceNotify(owner, id, on);
  }

  hideStory(owner: string, id: string, hidden: boolean): void {
    this.news.setStoryHidden(owner, id, hidden);
  }

  copy(from: string, to: string): number {
    return this.news.copySources(from, to);
  }

  private static toWire(s: FollowedSource, fresh: number): NewsSource {
    return {
      id: s.id,
      kind: s.kind,
      title: s.title,
      url: s.url,
      enabled: s.enabled === 1,
      notify: s.notifySince !== null,
      addedAt: s.followedAt,
      checkedAt: s.checkedAt,
      median: s.median,
      sample: s.sample,
      error: s.error,
      fresh,
    };
  }
}
