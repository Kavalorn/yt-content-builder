import { Injectable } from "@nestjs/common";
import type { YouTubeChannel } from "@ycb/contracts";
import { DomainEvents } from "../../../../platform/events/domain-events";
import { ChannelConnected } from "../../domain/events/channel-connected";
import { FirstChannelConnected } from "../../domain/events/first-channel-connected";
import { ConsentFlow } from "../../infrastructure/google-auth/consent-flow";
import { OAuthClientFiles } from "../../infrastructure/google-auth/oauth-client.files";
import { OAuthCredentials } from "../../infrastructure/google-auth/oauth-credentials";
import { ChannelRepository } from "../../infrastructure/persistence/channel.repository";
import { OwnChannelApi } from "../../infrastructure/youtube/own-channel.api";
import { YouTubeError } from "../../infrastructure/youtube/youtube.error";
import { ChannelCatalog } from "./channel-catalog.service";

export type Connected = {
  channel: YouTubeChannel;
  added: boolean;
  /** Збирались перепідключити інший: у Google обрали не той акаунт. */
  instead: string | null;
  /** Додавали новий, а Google віддав уже підключений — лише оновили його згоду. */
  already: boolean;
};

/** Чому Google віддав не той канал — і як узяти потрібний. */
export const PICK_ANOTHER =
  "У Google оберіть акаунт, де потрібний канал, а якщо канал на бренд-акаунті — оберіть його, коли Google запропонує вибір каналу.";

export type AddedClient = { clientId: string; project: string; url: string; redirectListed: boolean };

/** Підключення каналів: згода, власні проєкти Google Cloud, повернення від Google. */
@Injectable()
export class ChannelConnectionService {
  constructor(
    private readonly channels: ChannelRepository,
    private readonly catalog: ChannelCatalog,
    private readonly consent: ConsentFlow,
    private readonly clients: OAuthClientFiles,
    private readonly credentials: OAuthCredentials,
    private readonly ownChannel: OwnChannelApi,
    private readonly events: DomainEvents,
  ) {}

  /**
   * `client`: `undefined` — через той проєкт, яким канал уже підключено;
   * `null` — через спільний; id — через власний. Перепідключення не міняє проєкт мовчки.
   */
  async consentUrl(channelId?: string | null, client?: string | null): Promise<string> {
    const known = channelId ? this.channels.get(channelId) : null;
    if (channelId && !known) throw new YouTubeError("такого каналу немає серед підключених");
    const via = client === undefined ? (known?.clientId ?? null) : client;
    if (via && !this.clients.list().includes(via)) {
      throw new YouTubeError("такого клієнта немає — завантажте client_secret проєкту ще раз", 404);
    }
    return this.consent.url(known, via);
  }

  /** Клієнт без згоди нічого не змінює — тож одразу й посилання на згоду через нього. */
  async addClient(raw: unknown, channelId?: string | null): Promise<AddedClient> {
    const parsed = OAuthClientFiles.parse(ChannelConnectionService.json(raw));
    if (!parsed) {
      throw new YouTubeError("у файлі немає client_id і client_secret — це точно client_secret із Google Cloud?");
    }
    if (channelId && !this.channels.get(channelId)) throw new YouTubeError("такого каналу немає серед підключених", 404);

    this.clients.save(parsed);
    const redirectUri = this.credentials.redirectUri();
    return {
      clientId: parsed.clientId,
      project: OAuthClientFiles.projectOf(parsed.clientId),
      url: await this.consentUrl(channelId ?? null, parsed.clientId),
      // Без нашої адреси повернення Google відмовить словами redirect_uri_mismatch.
      redirectListed: parsed.redirectUris.length === 0 || parsed.redirectUris.includes(redirectUri),
    };
  }

  /**
   * Перший канал стає обраним і забирає задачі й розвідку, заведені без каналу.
   * Другий і далі — ні: додати канал не те саме, що перейти на нього. Теку у
   * відео-аппі дістає кожен.
   *
   * Додавали новий, а в Google обрали акаунт уже підключеного каналу — нового
   * не буде. Якщо згода прийшла ще й через інший проєкт, її не записуємо: інакше
   * «новий канал через свій проєкт» мовчки переводить на цей проєкт старий.
   */
  async connect(code: string, state: string | null): Promise<Connected> {
    const grant = await this.consent.exchange(code, state);
    const token = grant.tokens.accessToken;
    if (!token) throw new YouTubeError("Google не дав токена доступу");

    const own = await this.ownChannel.of(token, OAuthClientFiles.projectOfClient(grant.client));
    if (!own) {
      throw new YouTubeError(
        "у цього акаунта немає каналу YouTube — оберіть акаунт із каналом або заведіть канал у YouTube",
      );
    }

    const known = this.channels.get(own.id);
    if (!grant.meant && known && known.clientId !== grant.client) {
      throw new YouTubeError(
        `це вже підключений «${known.title}» — новий канал не додано, а «${known.title}» лишився на своєму проєкті. ${PICK_ANOTHER}`,
      );
    }

    const { added } = this.channels.saveGrant({
      channel: own,
      email: grant.email,
      tokens: grant.tokens,
      clientId: grant.client,
      at: Date.now(),
    });
    this.channels.ensureActive(own.id);
    if (this.channels.list().length === 1) this.events.emit(new FirstChannelConnected(own.id));
    // До читання каналу нижче: відповідь уже має показати його теку.
    this.events.emit(new ChannelConnected(own.id));

    const meant = grant.meant ? this.channels.get(grant.meant) : null;
    const channel = this.catalog.channelOf(own.id);
    if (!channel) throw new YouTubeError("канал підключено, але прочитати його не вдалося");
    return {
      channel,
      added,
      instead: meant && meant.id !== own.id ? meant.title : null,
      already: !added && !grant.meant,
    };
  }

  private static json(raw: unknown): unknown {
    if (typeof raw !== "string") return raw;
    try {
      return JSON.parse(raw);
    } catch {
      throw new YouTubeError("це не JSON — вставте файл client_secret із Google Cloud цілком");
    }
  }
}
