import type { AbTestService } from "../../application/ab-tests/ab-test.service";
import type { CardSections } from "../../application/card/card-sections";
import type { CardSuggester } from "../../application/card/card-suggester";
import type { CardService } from "../../application/card/card.service";
import type { ChannelAdminService } from "../../application/channels/channel-admin.service";
import type { ChannelCatalog } from "../../application/channels/channel-catalog.service";
import type { PublishSyncService } from "../../application/publish-sync.service";
import type { VideoUploadApi } from "../../infrastructure/youtube/video-upload.api";
import type { YouTubeVideosApi } from "../../infrastructure/youtube/youtube-videos.api";

export type PublishingServices = {
  channels: ChannelCatalog;
  admin: ChannelAdminService;
  cards: CardService;
  sections: CardSections;
  suggester: CardSuggester;
  uploads: VideoUploadApi;
  videos: YouTubeVideosApi;
  abTests: AbTestService;
  sync: PublishSyncService;
};

/** Служби публікації для конвеєра й маршрутів задач, що ще поза DI. Зникне разом із ними. */
export class PublishingBridge {
  private static services: PublishingServices | null = null;

  static connect(services: PublishingServices): void {
    PublishingBridge.services = services;
  }

  static get channels(): ChannelCatalog {
    return PublishingBridge.resolve().channels;
  }

  static get admin(): ChannelAdminService {
    return PublishingBridge.resolve().admin;
  }

  static get cards(): CardService {
    return PublishingBridge.resolve().cards;
  }

  static get sections(): CardSections {
    return PublishingBridge.resolve().sections;
  }

  static get suggester(): CardSuggester {
    return PublishingBridge.resolve().suggester;
  }

  static get uploads(): VideoUploadApi {
    return PublishingBridge.resolve().uploads;
  }

  static get videos(): YouTubeVideosApi {
    return PublishingBridge.resolve().videos;
  }

  static get abTests(): AbTestService {
    return PublishingBridge.resolve().abTests;
  }

  static get sync(): PublishSyncService {
    return PublishingBridge.resolve().sync;
  }

  private static resolve(): PublishingServices {
    if (!PublishingBridge.services) throw new Error("PublishingModule ще не піднявся — служби публікації недоступні");
    return PublishingBridge.services;
  }
}
