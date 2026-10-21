import { Injectable } from "@nestjs/common";
import { FeedHttp } from "../feeds/feed-http";

/**
 * Hacker News для часових рядів.
 *
 * Бали й коментарі — пачкою з Algolia: один запит віддає всі історії за
 * шість годин, а звірка з офіційним API на сорока історіях дала 39 збігів і
 * одну різницю в бал. Місце на головній знає лише офіційний API
 * (`/topstories` — п'ятсот id у порядку рейтингу), карму автора — теж він.
 */

const SEARCH = "https://hn.algolia.com/api/v1/search_by_date";
const FIREBASE = "https://hacker-news.firebaseio.com/v0";

/** Більше Algolia за один запит не віддає. */
const PAGE = 1000;

/** Стільки запитів на одне вікно. Ширше вікно ділиться навпіл, доки не влізе в сторінку. */
const MAX_REQUESTS = 12;

export type HnHit = {
  id: number;
  title: string;
  url: string | null;
  author: string;
  kind: "story" | "ask" | "show";
  createdAt: number;
  score: number;
  comments: number;
};

export type HnAuthor = { karma: number; since: number };

type RawHit = {
  objectID?: string;
  title?: string | null;
  url?: string | null;
  author?: string | null;
  points?: number | null;
  num_comments?: number | null;
  created_at_i?: number;
  _tags?: string[];
};

type Reply = { nbHits?: number; hits?: RawHit[] };

@Injectable()
export class HackerNewsApi {
  /**
   * Історії, створені в межах `[from, to)` (мілісекунди), з не менше ніж
   * `minScore` балами.
   */
  async stories(from: number, to: number, minScore = 0, signal?: AbortSignal): Promise<HnHit[]> {
    const found = new Map<number, HnHit>();
    const budget = { left: MAX_REQUESTS };
    await this.collect(Math.floor(from / 1000), Math.floor(to / 1000), minScore, found, budget, signal);
    return [...found.values()];
  }

  /** Місце в рейтингу (1–500) за id історії. */
  async ranks(signal?: AbortSignal): Promise<Map<number, number>> {
    const res = await FeedHttp.get(`${FIREBASE}/topstories.json`, signal);
    const ids = (await res.json()) as unknown;
    const ranks = new Map<number, number>();
    if (Array.isArray(ids)) ids.forEach((id, i) => typeof id === "number" && ranks.set(id, i + 1));
    return ranks;
  }

  /** `null` — такого користувача немає (видалений). */
  async author(name: string, signal?: AbortSignal): Promise<HnAuthor | null> {
    const res = await FeedHttp.get(`${FIREBASE}/user/${encodeURIComponent(name)}.json`, signal);
    const user = (await res.json()) as { karma?: number; created?: number } | null;
    if (!user || typeof user.karma !== "number") return null;
    return { karma: user.karma, since: (user.created ?? 0) * 1000 };
  }

  /** Вікно, у якому історій більше, ніж віддають за раз, ділиться навпіл. */
  private async collect(
    from: number,
    to: number,
    minScore: number,
    found: Map<number, HnHit>,
    budget: { left: number },
    signal?: AbortSignal,
  ): Promise<void> {
    if (budget.left <= 0) throw new Error("Hacker News: забагато історій для одного обходу");
    budget.left -= 1;

    const filters = [`created_at_i>=${from}`, `created_at_i<${to}`];
    if (minScore > 0) filters.push(`points>=${minScore}`);
    const params = new URLSearchParams({
      tags: "story",
      numericFilters: filters.join(","),
      hitsPerPage: String(PAGE),
    });
    const res = await FeedHttp.get(`${SEARCH}?${params}`, signal);
    const reply = (await res.json()) as Reply;
    const hits = reply.hits ?? [];

    if ((reply.nbHits ?? 0) > hits.length && to - from > 60) {
      const middle = Math.floor((from + to) / 2);
      await this.collect(from, middle, minScore, found, budget, signal);
      await this.collect(middle, to, minScore, found, budget, signal);
      return;
    }
    for (const raw of hits) {
      const hit = HackerNewsApi.parse(raw);
      if (hit) found.set(hit.id, hit);
    }
  }

  static parse(raw: RawHit): HnHit | null {
    const id = Number(raw.objectID);
    if (!Number.isInteger(id) || !raw.title || !raw.created_at_i) return null;
    const tags = raw._tags ?? [];
    return {
      id,
      title: raw.title,
      url: raw.url || null,
      author: raw.author ?? "",
      kind: tags.includes("ask_hn") ? "ask" : tags.includes("show_hn") ? "show" : "story",
      createdAt: raw.created_at_i * 1000,
      score: raw.points ?? 0,
      comments: raw.num_comments ?? 0,
    };
  }
}
