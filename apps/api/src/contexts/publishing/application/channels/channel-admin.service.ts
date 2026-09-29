import { Injectable } from "@nestjs/common";
import { ChannelSettingsRules } from "../../domain/channel-settings";
import { ChannelRecord, type ChannelRow } from "../../infrastructure/persistence/channel-record";
import { ChannelRepository } from "../../infrastructure/persistence/channel.repository";
import { OwnChannelApi } from "../../infrastructure/youtube/own-channel.api";
import { YouTubeError } from "../../infrastructure/youtube/youtube.error";
import { ProductionGateway } from "../ports/production.gateway";

/** Кутових дужок YouTube в описі не приймає. */
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Властивості каналу, що правляться з панелі; жодна, крім назви, не ходить у мережу. */
@Injectable()
export class ChannelAdminService {
  constructor(
    private readonly channels: ChannelRepository,
    private readonly ownChannel: OwnChannelApi,
    private readonly production: ProductionGateway,
  ) {}

  /** Уже заведені відео своїх каналів не змінюють. */
  switchTo(id: string): void {
    this.channels.setActive(this.known(id).id);
  }

  /** Канал лишається в списку з відео й історією: від'єднують найчастіше на час. */
  disconnect(id: string): void {
    this.channels.dropTokens(this.known(id).id);
  }

  /** Лише від'єднаний: прибраний канал віддає свої відео під обраний — свідомо, двома кроками. */
  forget(id: string): void {
    const row = this.known(id);
    if (ChannelRecord.tokens(row)) {
      throw new YouTubeError("спершу від'єднайте канал — прибрати можна лише від'єднаний", 409);
    }
    this.channels.delete(row.id);
  }

  /** Порожньо — блоку «Business Inquiries» в описах не буде. */
  setContact(id: string, raw: unknown): void {
    const row = this.known(id);
    if (raw !== null && typeof raw !== "string") throw new YouTubeError("пошта має бути рядком");
    const email = (raw ?? "").trim();
    if (email && !EMAIL.test(email)) throw new YouTubeError("це не схоже на пошту");
    this.channels.writeContactEmail(row.id, email);
  }

  /** Коштує одиницю квоти. */
  async refresh(id: string): Promise<void> {
    await this.ownChannel.refreshLook(this.known(id).id);
  }

  setSettings(id: string, raw: unknown): void {
    const row = this.known(id);
    const checked = ChannelSettingsRules.check(raw);
    if (!checked.ok) throw new YouTubeError(checked.error);
    this.channels.writeSettings(row.id, checked.value);
  }

  /**
   * Теку каналу вписує виробництво, коли її заводить. Уже заведені відео свою
   * теку не міняють: їхні файли лежать там, де робились.
   */
  setApp(id: string, raw: unknown): void {
    const row = this.known(id);
    if (raw !== null && typeof raw !== "string") throw new YouTubeError("тека — це шлях");
    const rel = (raw ?? "").trim();
    const problem = rel ? this.production.appProblem(rel) : null;
    if (problem) throw new YouTubeError(problem);
    this.channels.writeApp(row.id, rel);
  }

  private known(id: string): ChannelRow {
    const row = this.channels.get(id);
    if (!row) throw new YouTubeError("такого каналу немає серед підключених", 404);
    return row;
  }
}
