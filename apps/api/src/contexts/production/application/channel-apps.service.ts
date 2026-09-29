import { Injectable } from "@nestjs/common";
import { appRel } from "../../../platform/config";
import { ChannelAdminService, ChannelCatalog } from "../../publishing/public-api";
import type { AppBinding } from "../infrastructure/video-apps/video-app.directory";
import { VideoAppScaffold } from "../infrastructure/video-apps/video-app.scaffold";

/**
 * Тека кожного каналу у відео-аппі — своя й лише його.
 *
 * Заводиться, щойно канал підключили; створення відео й кнопка в
 * налаштуваннях — запасні шляхи для каналу, якому тоді не вдалось, чи
 * підключеного ще до того, як теки стали заводитись самі.
 */
@Injectable()
export class ChannelApps {
  constructor(
    private readonly channels: ChannelCatalog,
    private readonly admin: ChannelAdminService,
    private readonly scaffold: VideoAppScaffold,
  ) {}

  bindings(): AppBinding[] {
    return this.channels.apps();
  }

  /** Тека каналу — наявна або нова. Шлях — як у базі. */
  ensure(channelId: string): string {
    const channel = this.channels.find(channelId);
    if (!channel) throw new Error("такого каналу немає серед підключених");
    if (channel.app) return appRel(channel.app);

    const taken = this.bindings().flatMap((b) => (b.id !== channel.id && b.app ? [b.app] : []));
    const app = this.scaffold.forChannel({
      id: channel.id,
      title: channel.title,
      handle: channel.handle,
      niche: channel.settings.niche,
      taken,
    });
    this.admin.setApp(channel.id, app.rel);
    return app.rel;
  }
}
