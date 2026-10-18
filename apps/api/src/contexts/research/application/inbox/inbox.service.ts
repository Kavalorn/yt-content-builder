import { Injectable } from "@nestjs/common";
import type { InboxBoard, InboxItem } from "@ycb/contracts";
import { InboxArrival } from "../../domain/inbox/arrival";
import { Paging } from "../../domain/paging";
import { InboxRepository, type InboxCandidate } from "../../infrastructure/inbox/inbox.repository";
import { NewsBoardService } from "../news/news-board.service";
import { PeopleBoardService } from "../people/people-board.service";

const PAGE_SIZE = 50;

export type InboxRef = { kind: "post" | "story"; id: string };

/**
 * Підписки: що принесли люди й джерела з дзвіночком.
 *
 * Лежить, доки не позначать прочитаним: це пошта, а не стрічка. Свіже першим
 * за тим, коли ми його побачили, а не коли воно вийшло: Hacker News приносить
 * матеріал, коли той вибився нагору, а не коли його подали, — і новим для нас
 * він стає саме тоді.
 */
@Injectable()
export class InboxService {
  constructor(
    private readonly inbox: InboxRepository,
    private readonly people: PeopleBoardService,
    private readonly news: NewsBoardService,
  ) {}

  board(owner: string, page: { limit?: number; offset?: number } = {}): InboxBoard {
    const unread = this.unread(owner);
    const limit = Math.max(0, page.limit ?? PAGE_SIZE);
    const offset = Paging.clampOffset(page.offset ?? 0, limit, unread.length);
    const shown = limit === 0 ? [] : unread.slice(offset, offset + limit);

    return {
      items: this.items(owner, shown),
      unread: unread.length,
      upTo: unread.reduce<number | null>((max, r) => (max === null || r.firstSeen > max ? r.firstSeen : max), null),
      following: this.inbox.following(owner),
      page: { offset, limit, total: unread.length },
    };
  }

  /**
   * Непрочитане, побачене вперше пізніше за `since`, — давнє першим, повністю,
   * як у стрічці. Для доставки поза застосунком: туди йде все нове по черзі.
   */
  arrivals(owner: string, since: number): InboxItem[] {
    const fresh = this.unread(owner)
      .filter((r) => r.firstSeen > since)
      .reverse();
    return this.items(owner, fresh);
  }

  read(owner: string, items: InboxRef[]): void {
    this.inbox.markRead(owner, items);
  }

  /**
   * Усе прочитано — але лише те, що вже показали. Обхід міг принести нове між
   * відповіддю й кліком, і воно мусить дочекатись, поки його побачать.
   */
  readAll(owner: string, upTo: number): number {
    const seen = this.unread(owner).filter((r) => r.firstSeen <= upTo);
    this.inbox.markRead(owner, seen);
    return seen.length;
  }

  /** Посилання — повними постами й матеріалами, у тому ж порядку. Зниклого вже немає й тут. */
  private items(owner: string, refs: InboxCandidate[]): InboxItem[] {
    const { posts, accounts } = this.people.postsOf(
      owner,
      refs.filter((r) => r.kind === "post").map((r) => r.id),
    );
    const postById = new Map(posts.map((p) => [p.id, p]));
    const accountById = new Map(accounts.map((a) => [a.id, a]));
    const storyById = new Map(
      this.news.storiesOf(owner, refs.filter((r) => r.kind === "story").map((r) => r.id)).map((s) => [s.id, s]),
    );

    return refs.flatMap((ref): InboxItem[] => {
      if (ref.kind === "post") {
        const post = postById.get(ref.id);
        return post
          ? [{ kind: "post", id: ref.id, at: ref.firstSeen, post, account: accountById.get(post.accountId) ?? null }]
          : [];
      }
      const story = storyById.get(ref.id);
      return story ? [{ kind: "story", id: ref.id, at: ref.firstSeen, story }] : [];
    });
  }

  private unread(owner: string): InboxCandidate[] {
    return this.inbox
      .candidates(owner)
      .filter((c) => InboxArrival.isNew(c, c.notifySince))
      .sort((a, b) => b.firstSeen - a.firstSeen || b.publishedAt - a.publishedAt);
  }
}
