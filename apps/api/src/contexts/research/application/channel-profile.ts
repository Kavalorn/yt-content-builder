import { AnalyticsBridge } from "../../analytics/public-api";
import { findChannel } from "../../publishing/public-api";
import { OWN_ENOUGH, profileUsable, type ChannelProfile } from "../domain/news/summary";
import { freshVideos } from "../infrastructure/trends/store";

/**
 * Чим є наш канал — словами власника й назвами його відео.
 *
 * Потрібно двом кнопкам: оцінці новини («чи пасує каналу») і назвам нового
 * відео («якою мовою й яким голосом канал говорить»). Збирається однаково, тож
 * і живе одним місцем.
 */

/** Скільки назв ніші брати, коли власних відео замало. */
const AROUND = 12;

/** За який час відео ніші ще кажуть, про що вона зараз. */
const AROUND_DAYS = 30;

/** Назва, ніша й останні назви відео. `null` — такого каналу немає. */
export function channelBasics(owner: string): { title: string; niche: string; own: string[] } | null {
  const channel = owner ? findChannel(owner) : null;
  if (!channel) return null;
  return { title: channel.title, niche: channel.settings.niche, own: AnalyticsBridge.titles.recent(owner) };
}

/**
 * Профіль каналу. `null` разом із причиною — звіряти нема з чим.
 *
 * Власні назви відео — головне мірило. У нового каналу їх ще немає, і тоді
 * тематику підказують свіжі відео ніші: найпомітніші з каналів, за якими він
 * стежить.
 */
export function channelProfile(owner: string): { profile: ChannelProfile | null; note: string | null } {
  const basics = channelBasics(owner);
  if (!basics) return { profile: null, note: "каналу немає — оцінювати нема під що" };

  const { own } = basics;
  const around =
    own.length >= OWN_ENOUGH
      ? []
      : freshVideos(owner, Date.now() - AROUND_DAYS * 86_400_000)
          .filter((v) => !v.hidden)
          .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
          .slice(0, AROUND)
          .map((v) => v.title);

  const profile: ChannelProfile = { title: basics.title, niche: basics.niche, own, around };
  return profileUsable(profile)
    ? { profile, note: null }
    : { profile: null, note: "ніша каналу не задана, а відео в нього ще немає — нема з чим звіряти" };
}
