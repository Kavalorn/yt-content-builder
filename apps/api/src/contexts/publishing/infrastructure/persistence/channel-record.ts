import { DEFAULT_PUBLISH_TIMES, type ChannelSettings } from "@ycb/contracts";
import { config, defaultVideoApp } from "../../../../platform/config";
import { ChannelSettingsRules, type StoredSettings } from "../../domain/channel-settings";
import { ANALYTICS_SCOPE, CAPTIONS_SCOPE, MANAGE_SCOPE, REVENUE_SCOPE } from "../youtube/youtube.endpoints";
import type { Tokens } from "../youtube/youtube.types";
import type { youtubeChannels } from "./schema";

export type ChannelRow = typeof youtubeChannels.$inferSelect;

/**
 * Прочитання рядка каналу: ключі, права згоди й своє в каналу. Значення з
 * конфігу — те, чим жив канал, поки він був один; без каналу взагалі теж конфіг.
 */
export class ChannelRecord {
  /** `null` — канал від'єднано або запис не читається. */
  static tokens(row: ChannelRow | null): Tokens | null {
    if (!row?.tokensJson) return null;
    try {
      const parsed = JSON.parse(row.tokensJson) as Tokens;
      return parsed.refreshToken ? parsed : null;
    } catch {
      return null;
    }
  }

  /** Чи можна просто зараз стукати в YouTube від імені каналу. */
  static usable(row: ChannelRow | null): row is ChannelRow {
    return Boolean(row && ChannelRecord.tokens(row) && !row.problem);
  }

  static mayManage(tokens: Tokens | null): boolean {
    return ChannelRecord.hasScope(tokens, MANAGE_SCOPE);
  }

  /** Google дає зняти окремі галочки на згоді — перевіряти треба запис, а не прохання. */
  static mayAnalyze(tokens: Tokens | null): boolean {
    return ChannelRecord.hasScope(tokens, ANALYTICS_SCOPE);
  }

  static maySeeRevenue(tokens: Tokens | null): boolean {
    return ChannelRecord.hasScope(tokens, REVENUE_SCOPE);
  }

  static mayCaption(tokens: Tokens | null): boolean {
    return ChannelRecord.hasScope(tokens, CAPTIONS_SCOPE);
  }

  /** Монетизації в конфігу ніколи не було: канал без своєї відповіді — без неї. */
  static configSettings(): ChannelSettings {
    return {
      language: config.youtube.language || "en",
      categoryId: config.youtube.categoryId || "28",
      privacy: config.youtube.privacy || "private",
      musicCaption: config.music.caption,
      musicBpm: config.music.bpm,
      niche: config.trends?.niche?.trim() ?? "",
      publishTimes: [...DEFAULT_PUBLISH_TIMES],
      monetize: false,
    };
  }

  static settings(row: ChannelRow | null) {
    if (!row) return { settings: ChannelRecord.configSettings(), inherited: [] };
    return ChannelSettingsRules.effective(ChannelRecord.stored(row), ChannelRecord.configSettings());
  }

  /** `null` у рядку — тека з конфігу; порожній рядок — теки ще немає. */
  static app(row: ChannelRow | null): { app: string | null; inherited: boolean } {
    if (!row || row.videoApp === null) return { app: defaultVideoApp.rel, inherited: true };
    return { app: row.videoApp.trim() || null, inherited: false };
  }

  /** Пошта для «Business Inquiries» в описі відео цього каналу. */
  static contact(row: ChannelRow | null): string | null {
    const own = row?.contactEmail;
    if (own === null || own === undefined) return ChannelRecord.configContact();
    return own.trim() || null;
  }

  static contactInherited(row: ChannelRow | null): boolean {
    return (row?.contactEmail ?? null) === null && ChannelRecord.configContact() !== null;
  }

  private static configContact(): string | null {
    return config.youtube.contactEmail?.trim() || null;
  }

  private static hasScope(tokens: Tokens | null, scope: string): boolean {
    return Boolean(tokens?.scope?.split(" ").includes(scope));
  }

  private static stored(row: ChannelRow): StoredSettings {
    return {
      language: row.language,
      categoryId: row.categoryId,
      privacy: row.privacy as StoredSettings["privacy"],
      musicCaption: row.musicCaption,
      musicBpm: row.musicBpm,
      niche: row.niche,
      publishTimes: ChannelSettingsRules.readTimes(row.publishTimes),
      monetize: row.monetize === null ? null : row.monetize === 1,
    };
  }
}
