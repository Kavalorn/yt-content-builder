import { Injectable } from "@nestjs/common";
import type { Job, JobState } from "../../../production/public-api";
import { TITLE_MAX, type Card } from "../../domain/card";
import { Description, type Chapter } from "../../domain/description";
import { ChannelRecord } from "../../infrastructure/persistence/channel-record";
import { ChannelRepository } from "../../infrastructure/persistence/channel.repository";

/**
 * Картка відео: те, що людина бачить перед публікацією, і те, що поїде на
 * канал. Типові значення — про безпеку: `private`, розділи з реальних
 * таймкодів, `madeForKids: false`. Пошта й типові поля — каналу задачі, не обраного.
 */
@Injectable()
export class CardService {
  constructor(private readonly channels: ChannelRepository) {}

  /** Правки людини переважують зібране з задачі. */
  of(job: Job, state: JobState): Card {
    const defaults = ChannelRecord.settings(this.channels.ofJob(job.channel_id)).settings;
    const contact = this.contactFor(job);
    return {
      title: (state.publishTitle ?? job.title).slice(0, TITLE_MAX),
      description: Description.withContact(state.publishDescription ?? this.defaultDescription(job, state), contact),
      tags: state.publishTags ?? [],
      privacy: state.publishPrivacy ?? defaults.privacy,
      publishAt: state.publishAt ?? null,
      categoryId: state.publishCategoryId ?? defaults.categoryId,
      madeForKids: state.publishMadeForKids ?? false,
      monetize: state.publishMonetize ?? defaults.monetize,
      titleTest: state.publishTitleTest ?? [],
    };
  }

  contactFor(job: Pick<Job, "channel_id">): string | null {
    return ChannelRecord.contact(this.channels.ofJob(job.channel_id));
  }

  /**
   * Без моделі: бриф, пошта й розділи з перших слів актів. Не гарний, але
   * чесний опис, у якому працює перемотка; гарний робиться кнопкою.
   */
  defaultDescription(job: Job, state: JobState): string {
    const chapters: Chapter[] = (state.acts ?? []).map((a, i) => ({
      at: i === 0 ? 0 : a.start,
      title: CardService.actTitle(a.text) || `Частина ${i + 1}`,
    }));
    return Description.compose({
      hook: job.description?.trim() ?? "",
      chapters,
      sources: state.scriptSources ?? [],
      durationSec: state.voiceSec ?? null,
      contact: this.contactFor(job),
    });
  }

  /** Картка → поля стану: маршрут і крок пишуть однаково. */
  static patch(card: Card): JobState {
    return {
      publishTitle: card.title,
      publishDescription: card.description,
      publishTags: card.tags,
      publishPrivacy: card.privacy,
      publishAt: card.publishAt,
      publishCategoryId: card.categoryId,
      publishMadeForKids: card.madeForKids,
      publishMonetize: card.monetize,
      publishTitleTest: card.titleTest,
    };
  }

  /** Обрізане по слову речення з комою чи тире на кінці виглядає як обрив. */
  private static actTitle(text: string): string {
    return text
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .slice(0, 4)
      .join(" ")
      .replace(/[\s,.;:—–-]+$/, "");
  }
}
