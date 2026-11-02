import { Injectable } from "@nestjs/common";
import type { ChannelSettings, ChannelState, QuotaState, YouTubeChannel, YouTubeStatus } from "@ycb/contracts";
import { OAuthClientFiles } from "../../infrastructure/google-auth/oauth-client.files";
import { OAuthCredentials } from "../../infrastructure/google-auth/oauth-credentials";
import { ChannelRecord, type ChannelRow } from "../../infrastructure/persistence/channel-record";
import { ChannelRepository } from "../../infrastructure/persistence/channel.repository";
import { SCOPES } from "../../infrastructure/youtube/youtube.endpoints";
import { YouTubeUrls } from "../../infrastructure/youtube/youtube-urls";
import { ProductionGateway } from "../ports/production.gateway";
import { QuotaService } from "../quota/quota.service";

export type ChannelSetup = { channel: string | null; title: string | null; settings: ChannelSettings; app: string | null };

/**
 * Канали очима панелі й сусідів. Обраний канал вирішує, для кого нове відео;
 * уже заведене відео їде на свій канал, хай який обраний. Мережу не чіпає.
 */
@Injectable()
export class ChannelCatalog {
  constructor(
    private readonly channels: ChannelRepository,
    private readonly credentials: OAuthCredentials,
    private readonly clients: OAuthClientFiles,
    private readonly quota: QuotaService,
    private readonly production: ProductionGateway,
  ) {}

  async status(): Promise<YouTubeStatus> {
    const creds = await this.credentials.shared();
    const rows = this.channels.list();
    const counts = this.jobCounts(rows, this.channels.active());
    const channels = rows.map((row) => ChannelCatalog.view(row, counts));
    const current = channels.find((c) => c.id === this.channels.active()?.id) ?? null;

    return {
      configured: Boolean(creds),
      channels,
      active: current?.id ?? null,
      channel: current,
      connected: current?.state === "ok",
      redirectUri: this.credentials.redirectUri(),
      credentialsFile: this.credentials.path(),
      scopes: SCOPES,
      problem: creds ? null : `немає client_secret: покладіть файл із Google Cloud у ${this.credentials.path()}`,
      clients: this.clients.list().map((clientId) => ({ clientId, project: OAuthClientFiles.projectOf(clientId) })),
    };
  }

  /** Канал задачі — або обраний, якщо свого вже немає. */
  channelOf(channelId: string | null | undefined): YouTubeChannel | null {
    return this.viewOf(this.channels.ofJob(channelId));
  }

  /** Рівно цей канал, без запасного обраного. */
  find(id: string | null | undefined): YouTubeChannel | null {
    return this.viewOf(this.channels.get(id));
  }

  /** Чия тека котра — без походу по ключі, тож і без очікування. */
  apps(): { id: string; title: string; app: string | null }[] {
    return this.channels.list().map((row) => ({ id: row.id, title: row.title, app: ChannelRecord.app(row).app }));
  }

  hasLive(): boolean {
    return this.channels.list().some((row) => ChannelRecord.usable(row));
  }

  liveIds(): string[] {
    return this.channels
      .list()
      .filter((row) => ChannelRecord.usable(row))
      .map((r) => r.id);
  }

  /** Живі й від'єднані: новинам ключ не потрібен. */
  ids(): string[] {
    return this.channels.list().map((r) => r.id);
  }

  /** `null` — каналів немає зовсім. */
  orActive(id: string | null | undefined): string | null {
    return this.channels.get(id)?.id ?? this.channels.active()?.id ?? null;
  }

  /** Своє в каналу задачі: мова й категорія, стиль підкладки, ніша, тека. */
  setup(channelId: string | null | undefined): ChannelSetup {
    const row = this.channels.ofJob(channelId);
    return {
      channel: row?.id ?? null,
      title: row?.title ?? null,
      settings: ChannelRecord.settings(row).settings,
      app: ChannelRecord.app(row).app,
    };
  }

  /** Пошта для опису — каналу задачі, а не обраного. */
  contactFor(channelId: string | null | undefined): string | null {
    return ChannelRecord.contact(this.channels.ofJob(channelId));
  }

  /** `null` — спільний проєкт. */
  projectOf(channelId: string | null | undefined): string | null {
    return OAuthClientFiles.projectOfClient(this.channels.ofJob(channelId)?.clientId ?? null);
  }

  quotaOf(channelId: string | null | undefined, now?: number): QuotaState {
    return this.quota.state(this.projectOf(channelId), now);
  }

  affordableFor(channelId: string | null | undefined, units: number): boolean {
    return this.quota.affordable(units, this.projectOf(channelId));
  }

  private viewOf(row: ChannelRow | null): YouTubeChannel | null {
    return row ? ChannelCatalog.view(row, this.jobCounts(this.channels.list(), this.channels.active())) : null;
  }

  /** Задачі без каналу чи з прибраним каналом стоять під обраним — і рахуються до нього. */
  private jobCounts(rows: ChannelRow[], active: ChannelRow | null): Map<string, number> {
    const known = new Set(rows.map((r) => r.id));
    const counts = new Map<string, number>();
    let stray = 0;
    for (const [channel, n] of this.production.jobsPerChannel()) {
      if (channel && known.has(channel)) counts.set(channel, n);
      else stray += n;
    }
    if (active) counts.set(active.id, (counts.get(active.id) ?? 0) + stray);
    return counts;
  }

  private static view(row: ChannelRow, counts: Map<string, number>): YouTubeChannel {
    const tokens = ChannelRecord.tokens(row);
    const { settings, inherited } = ChannelRecord.settings(row);
    const { app, inherited: appInherited } = ChannelRecord.app(row);
    return {
      id: row.id,
      title: row.title,
      handle: row.handle,
      thumb: row.thumb,
      url: YouTubeUrls.channel(row.id),
      email: row.email,
      state: ChannelCatalog.stateOf(row),
      // Проблема від'єднаного каналу вже нічого не означає.
      problem: tokens ? row.problem : null,
      canManage: ChannelRecord.mayManage(tokens),
      canAnalyze: ChannelRecord.mayAnalyze(tokens),
      canSeeRevenue: ChannelRecord.maySeeRevenue(tokens),
      canCaption: ChannelRecord.mayCaption(tokens),
      connectedAt: row.connectedAt,
      contactEmail: ChannelRecord.contact(row),
      contactInherited: ChannelRecord.contactInherited(row),
      jobs: counts.get(row.id) ?? 0,
      settings,
      inherited,
      app,
      appInherited,
      client: { own: row.clientId !== null, project: OAuthClientFiles.projectOfClient(row.clientId), clientId: row.clientId },
    };
  }

  private static stateOf(row: ChannelRow): ChannelState {
    if (!ChannelRecord.tokens(row)) return "off";
    return row.problem ? "broken" : "ok";
  }
}
