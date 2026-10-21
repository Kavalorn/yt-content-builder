import { Injectable } from "@nestjs/common";
import type {
  PeopleAccount,
  PeopleBoard,
  PeopleMedia,
  PeoplePlatform,
  PeoplePost,
  PeopleQuote,
  PeopleSweepRow as WirePeopleSweep,
} from "@ycb/contracts";
import { PersonHandle } from "../../domain/people/handle";
import { PostScoring, type PeopleSortKey, type PersonBase, type SortDirection } from "../../domain/people/score";
import { Paging } from "../../domain/paging";
import { TextSearch } from "../../domain/search";
import {
  PeopleRepository,
  type FeedPostRow,
  type FollowedAccount,
  type PeopleSweepRow,
} from "../../infrastructure/people/people.repository";
import { PeopleConfig } from "./people.config";
import { PeopleSummaryService } from "./people-summary.service";
import { PeopleSweepService } from "./people-sweep.service";
import { PeopleTranslateService } from "./people-translate.service";

const PAGE_SIZE = 50;
const DAY_MS = 86_400_000;

export type PeopleFilters = {
  /** Нуль — без вікна: усе, що ще лежить у базі. */
  days?: number;
  accountId?: string;
  /** Підрядок у тексті поста чи процитованого. */
  q?: string;
  /** Порядок одним ключем; без нього — свіжі першими. */
  sort?: PeopleSortKey;
  /** Без напряму — природний для ключа. */
  dir?: SortDirection;
  /** Лише принесене останнім обходом. Межі ще немає (обходів менше двох) — нічого. */
  onlyNew?: boolean;
  /** Нуль — постів не треба, лише список людей і стан обходу. */
  limit?: number;
  offset?: number;
};

/** Стрічка людей каналу: за замовчуванням свіжі пости першими, сторінками. */
@Injectable()
export class PeopleBoardService {
  constructor(
    private readonly people: PeopleRepository,
    private readonly sweeps: PeopleSweepService,
    private readonly translations: PeopleTranslateService,
    private readonly summaries: PeopleSummaryService,
  ) {}

  board(owner: string, filters: PeopleFilters = {}): PeopleBoard {
    const now = Date.now();
    const days = filters.days ?? PeopleConfig.windowDays();
    // Усі пости людей каналу: типове рахується з усієї бази, а не з вікна стрічки.
    const all = this.people.feed(owner, 0);
    const since = days === 0 ? 0 : now - days * DAY_MS;
    const rows = all.filter((r) => r.publishedAt >= since);
    const bases = PeopleBoardService.bases(all, now);
    const newSince = this.people.newSince(owner);
    const isNew = (r: FeedPostRow) => newSince !== null && r.firstSeen > newSince;

    const found = TextSearch.matcher(filters.q);
    // Множник — до порядку: за ним теж шикують, і не лише в межах сторінки.
    const picked = PostScoring.sort(
      rows
        .filter(
          (r) =>
            (!filters.accountId || r.accountId === filters.accountId) &&
            (!filters.onlyNew || isNew(r)) &&
            (found(r.text) || found(PeopleBoardService.quote(r)?.text ?? "")),
        )
        .map((r) => ({ ...r, outlier: PostScoring.outlier(r, bases.get(r.accountId)?.median ?? null) })),
      filters.sort ?? "fresh",
      filters.dir,
    );
    const limit = Math.max(0, filters.limit ?? PAGE_SIZE);
    const offset = Paging.clampOffset(filters.offset ?? 0, limit, picked.length);
    const page = limit === 0 ? [] : picked.slice(offset, offset + limit);

    return {
      posts: this.withDigests(owner, page),
      accounts: this.accounts(owner, rows, bases),
      sweep: {
        ...this.sweeps.progress(owner),
        last: PeopleBoardService.toWireSweep(this.people.lastSweep(owner)),
        newSince,
        nextAt: this.sweeps.nextAt(owner),
        every: this.sweeps.every(owner),
      },
      window: { days },
      // Нові у вікні — без інших відборів: число на перемикачі «лише нові».
      counts: { new: rows.filter(isNew).length },
      page: { offset, limit, total: picked.length },
      rateable: this.summaries.rateable(owner),
    };
  }

  /**
   * Пости за id — у тому самому вигляді, що й у стрічці: з множником проти
   * типового й перекладом, разом із людьми, чиї вони. Для підписок: туди йде
   * принесене підписками, а не сторінка стрічки.
   */
  postsOf(owner: string, ids: string[]): { posts: PeoplePost[]; accounts: PeopleAccount[] } {
    if (ids.length === 0) return { posts: [], accounts: [] };
    const now = Date.now();
    const all = this.people.feed(owner, 0);
    const bases = PeopleBoardService.bases(all, now);
    const wanted = new Set(ids);
    const rows = all
      .filter((r) => wanted.has(r.id))
      .map((r) => ({ ...r, outlier: PostScoring.outlier(r, bases.get(r.accountId)?.median ?? null) }));
    const since = now - PeopleConfig.windowDays() * DAY_MS;
    return {
      posts: this.withDigests(owner, rows),
      accounts: this.accounts(owner, all.filter((r) => r.publishedAt >= since), bases),
    };
  }

  /** Переклади, змісти й оцінки під канал — лише для того, що піде у відповідь. */
  private withDigests(owner: string, rows: (FeedPostRow & { outlier: PeoplePost["outlier"] })[]): PeoplePost[] {
    const ids = rows.map((row) => row.id);
    const translated = this.translations.translationsOf(rows);
    const summaries = this.summaries.summariesOf(rows);
    const fits = this.summaries.fitsOf(owner, ids);
    const errors = this.summaries.errorsOf(owner, ids);
    return rows.map((row) => ({
      ...PeopleBoardService.toWirePost(row),
      outlier: row.outlier,
      translation: translated.get(row.id) ?? null,
      summary: summaries.get(row.id) ?? null,
      fit: fits.get(row.id) ?? null,
      summaryError: errors.get(row.id) ?? null,
    }));
  }

  /**
   * Люди каналу. Найвідоміші вгорі: за кількістю читачів; ще не прочитані — у
   * кінці, за порядком додавання. `rows` — пости вікна: з них «скільки у вікні».
   */
  private accounts(owner: string, rows: FeedPostRow[], bases: Map<string, PersonBase>): PeopleAccount[] {
    const perAccount = new Map<string, number>();
    for (const r of rows) perAccount.set(r.accountId, (perAccount.get(r.accountId) ?? 0) + 1);
    const lastPosts = this.people.lastPosts();
    return this.people
      .followedAccounts(owner)
      .map((a, i) => ({ a, i }))
      .sort((x, y) => (y.a.followers ?? -1) - (x.a.followers ?? -1) || x.i - y.i)
      .map(({ a }) => ({
        ...PeopleBoardService.toWireAccount(a, perAccount.get(a.id) ?? 0, lastPosts.get(a.id) ?? null),
        median: bases.get(a.id)?.median ?? null,
        sample: bases.get(a.id)?.sample ?? 0,
      }));
  }

  /** Типовий пост кожної людини — з її постів, що є в базі. */
  private static bases(rows: FeedPostRow[], now: number): Map<string, PersonBase> {
    const byAccount = new Map<string, FeedPostRow[]>();
    for (const r of rows) byAccount.set(r.accountId, [...(byAccount.get(r.accountId) ?? []), r]);
    return new Map(
      [...byAccount].map(([id, posts]) => [id, PostScoring.base(posts.map((p) => ({ ...p, pinned: p.pinned === 1 })), now)]),
    );
  }

  private static quote(row: FeedPostRow): PeopleQuote | null {
    return PeopleBoardService.json<PeopleQuote>(row.quoteJson);
  }

  private static json<T>(raw: string | null): T | null {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  private static toWirePost(
    row: FeedPostRow,
  ): Omit<PeoplePost, "translation" | "outlier" | "summary" | "fit" | "summaryError"> {
    return {
      id: row.id,
      accountId: row.accountId,
      platform: row.platform as PeoplePlatform,
      handle: row.handle,
      name: row.name,
      avatar: row.avatar,
      url: row.url,
      text: row.text,
      publishedAt: row.publishedAt,
      firstSeen: row.firstSeen,
      pinned: row.pinned === 1,
      quote: PeopleBoardService.quote(row),
      media: PeopleBoardService.json<PeopleMedia[]>(row.mediaJson) ?? [],
      likes: row.likes,
      reposts: row.reposts,
      replies: row.replies,
      quotes: row.quotes,
      bookmarks: row.bookmarks,
      views: row.views,
    };
  }

  private static toWireAccount(
    a: FollowedAccount,
    fresh: number,
    lastPostAt: number | null,
  ): Omit<PeopleAccount, "median" | "sample"> {
    return {
      id: a.id,
      platform: a.platform as PeoplePlatform,
      handle: a.handle,
      name: a.name,
      avatar: a.avatar,
      url: PersonHandle.profileUrl({ platform: "x", handle: a.handle }),
      followers: a.followers,
      enabled: a.enabled === 1,
      notify: a.notifySince !== null,
      addedAt: a.followedAt,
      checkedAt: a.checkedAt,
      error: a.error,
      note: a.note,
      bio: a.bio,
      fresh,
      lastPostAt,
    };
  }

  private static toWireSweep(row: PeopleSweepRow | null): WirePeopleSweep | null {
    return (
      row && {
        id: row.id,
        started_at: row.startedAt,
        finished_at: row.finishedAt,
        reason: row.reason,
        accounts: row.accounts,
        posts: row.posts,
        fresh: row.fresh,
        error: row.error,
      }
    );
  }
}
