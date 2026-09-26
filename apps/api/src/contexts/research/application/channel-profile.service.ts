import { forwardRef, Inject, Injectable } from "@nestjs/common";
import { ChannelTitlesService } from "../../analytics/public-api";
import { findChannel } from "../../publishing/public-api";
import { NewsSummaryRules, type ChannelProfile } from "../domain/news/summary";
import { TrendRepository } from "../infrastructure/trends/trend.repository";

/** Скільки назв ніші брати, коли власних відео замало. */
const AROUND = 12;
const AROUND_DAYS = 30;
const DAY_MS = 86_400_000;

export type ChannelBasics = { title: string; niche: string; own: string[] };
export type ProfileResult = { profile: ChannelProfile | null; note: string | null };

/**
 * Чим є наш канал — словами власника й назвами його відео. Потрібно оцінці
 * новини («чи пасує каналу») і назвам нового відео.
 */
@Injectable()
export class ChannelProfileService {
  constructor(
    @Inject(forwardRef(() => ChannelTitlesService)) private readonly titles: ChannelTitlesService,
    private readonly trends: TrendRepository,
  ) {}

  /** `null` — такого каналу немає. */
  basics(owner: string): ChannelBasics | null {
    const channel = owner ? findChannel(owner) : null;
    if (!channel) return null;
    return { title: channel.title, niche: channel.settings.niche, own: this.titles.recent(owner) };
  }

  /** У нового каналу власних назв ще немає — тематику підказують свіжі хіти ніші. */
  profile(owner: string): ProfileResult {
    const basics = this.basics(owner);
    if (!basics) return { profile: null, note: "каналу немає — оцінювати нема під що" };

    const profile: ChannelProfile = {
      title: basics.title,
      niche: basics.niche,
      own: basics.own,
      around: basics.own.length >= NewsSummaryRules.OWN_ENOUGH ? [] : this.nicheTitles(owner),
    };
    return NewsSummaryRules.profileUsable(profile)
      ? { profile, note: null }
      : { profile: null, note: "ніша каналу не задана, а відео в нього ще немає — нема з чим звіряти" };
  }

  private nicheTitles(owner: string): string[] {
    return this.trends
      .freshVideos(owner, Date.now() - AROUND_DAYS * DAY_MS)
      .filter((v) => !v.hidden)
      .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
      .slice(0, AROUND)
      .map((v) => v.title);
  }
}
