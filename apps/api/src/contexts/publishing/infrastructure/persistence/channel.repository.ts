import { Inject, Injectable } from "@nestjs/common";
import type { ChannelSettings } from "@ycb/contracts";
import { asc, eq, sql } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { SettingsService } from "../../../settings/public-api";
import type { OwnChannel, Tokens } from "../youtube/youtube.types";
import { ChannelRecord, type ChannelRow } from "./channel-record";
import { youtubeChannels } from "./schema";

/** Id, а не номер у списку: список міняється. */
const ACTIVE_KEY = "youtube_active_channel";

export type Grant = {
  channel: OwnChannel;
  email: string | null;
  tokens: Tokens;
  /** `null` — спільний клієнт із конфігу. */
  clientId: string | null;
  at: number;
};

/** Підключені канали: хто вони, чим до них стукати і котрий зараз обраний. */
@Injectable()
export class ChannelRepository {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly settings: SettingsService,
  ) {}

  /** У порядку підключення; `rowid` — щоб рівні мітки не тасувались. */
  list(): ChannelRow[] {
    return this.db.select().from(youtubeChannels).orderBy(asc(youtubeChannels.addedAt), sql`rowid`).all();
  }

  get(id: string | null | undefined): ChannelRow | null {
    return id ? (this.db.select().from(youtubeChannels).where(eq(youtubeChannels.id, id)).get() ?? null) : null;
  }

  /** Записаний може вже не існувати — тоді обраний перший: «ні для якого» відповіді не буває. */
  active(): ChannelRow | null {
    return this.get(this.settings.get(ACTIVE_KEY)) ?? this.list()[0] ?? null;
  }

  setActive(id: string): void {
    this.settings.set(ACTIVE_KEY, id);
  }

  ensureActive(id: string): void {
    if (!this.get(this.settings.get(ACTIVE_KEY))) this.setActive(id);
  }

  /** Задача без каналу чи з прибраним каналом іде за обраним — і повернеться, щойно канал підключать. */
  ofJob(channelId: string | null | undefined): ChannelRow | null {
    return this.get(channelId) ?? this.active();
  }

  writeTokens(id: string, tokens: Tokens): void {
    this.db.update(youtubeChannels).set({ tokensJson: JSON.stringify(tokens) }).where(eq(youtubeChannels.id, id)).run();
  }

  /** `null` — Google знову приймає згоду. */
  markProblem(id: string, problem: string | null): void {
    this.db.update(youtubeChannels).set({ problem }).where(eq(youtubeChannels.id, id)).run();
  }

  /**
   * Той самий канал оновлюється, а не заводиться вдруге; дата появи лишається
   * першою. Новий канал одразу бере значення з конфігу у свій рядок, а теку з
   * конфігу — лише перший на чистій базі; решта дістають свою, щойно підключились.
   */
  saveGrant(grant: Grant): { added: boolean } {
    const known = this.get(grant.channel.id);
    const values = {
      title: grant.channel.title,
      handle: grant.channel.handle,
      thumb: grant.channel.thumb,
      email: grant.email ?? known?.email ?? null,
      tokensJson: JSON.stringify(grant.tokens),
      problem: null,
      connectedAt: grant.at,
      // Токен оновлення діє лише з клієнтом, що його видав.
      clientId: grant.clientId,
    };

    if (known) {
      this.db.update(youtubeChannels).set(values).where(eq(youtubeChannels.id, known.id)).run();
      return { added: false };
    }

    const own = ChannelRecord.configSettings();
    const first = this.list().length === 0;
    this.db
      .insert(youtubeChannels)
      .values({
        id: grant.channel.id,
        ...values,
        contactEmail: "",
        videoApp: first ? null : "",
        language: own.language,
        categoryId: own.categoryId,
        privacy: own.privacy,
        musicCaption: own.musicCaption,
        musicBpm: own.musicBpm,
        niche: "",
        publishTimes: JSON.stringify(own.publishTimes),
        monetize: own.monetize ? 1 : 0,
        addedAt: grant.at,
      })
      .run();
    return { added: true };
  }

  updateLook(id: string, channel: OwnChannel): void {
    this.db
      .update(youtubeChannels)
      .set({ title: channel.title, handle: channel.handle, thumb: channel.thumb })
      .where(eq(youtubeChannels.id, id))
      .run();
  }

  /** Від'єднаний канал нічого не просить, крім нового підключення. */
  dropTokens(id: string): void {
    this.db.update(youtubeChannels).set({ tokensJson: null, problem: null }).where(eq(youtubeChannels.id, id)).run();
  }

  delete(id: string): void {
    this.db.delete(youtubeChannels).where(eq(youtubeChannels.id, id)).run();
  }

  writeContactEmail(id: string, email: string): void {
    this.db.update(youtubeChannels).set({ contactEmail: email }).where(eq(youtubeChannels.id, id)).run();
  }

  writeSettings(id: string, patch: Partial<ChannelSettings>): void {
    if (Object.keys(patch).length === 0) return;
    const { publishTimes, monetize, ...rest } = patch;
    const values = {
      ...rest,
      ...(publishTimes ? { publishTimes: JSON.stringify(publishTimes) } : {}),
      ...(monetize !== undefined ? { monetize: monetize ? 1 : 0 } : {}),
    };
    this.db.update(youtubeChannels).set(values).where(eq(youtubeChannels.id, id)).run();
  }

  /** Порожній рядок — забрати теку. */
  writeApp(id: string, rel: string): void {
    this.db.update(youtubeChannels).set({ videoApp: rel }).where(eq(youtubeChannels.id, id)).run();
  }
}
