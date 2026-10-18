import { Injectable } from "@nestjs/common";
import type { InboxItem, PeoplePost, PeopleTranslation } from "@ycb/contracts";
import { PeopleBoardService } from "../people/people-board.service";
import { PeopleTranslateService } from "../people/people-translate.service";
import { InboxService } from "./inbox.service";

/**
 * Підписки для сусідів: що нового принесли люди й джерела з дзвіночком і
 * переклад поста на прохання. Через це сповіщення дістають розвідку, не
 * заглядаючи в її стрічки.
 */
@Injectable()
export class SubscriptionFeed {
  constructor(
    private readonly inbox: InboxService,
    private readonly people: PeopleBoardService,
    private readonly translations: PeopleTranslateService,
  ) {}

  /** Нове з дзвіночків каналу, побачене вперше пізніше за `since`, — давнє першим. */
  arrivals(owner: string, since: number): InboxItem[] {
    return this.inbox.arrivals(owner, since);
  }

  /** Пост, як у стрічці каналу, — з перекладом, якщо його вже складали. `null` — поста вже немає. */
  post(owner: string, id: string): PeoplePost | null {
    return this.people.postsOf(owner, [id]).posts[0] ?? null;
  }

  /** Переклад українською: готовий — одразу, ні — модель складає (секунди). */
  translate(id: string): Promise<PeopleTranslation> {
    return this.translations.translate(id);
  }
}
