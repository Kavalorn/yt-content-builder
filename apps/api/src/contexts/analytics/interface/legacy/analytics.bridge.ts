import type { ChannelTitlesService } from "../../application/channel-titles.service";

/** Аналітика для коду розвідки, який ще живе поза DI. Зникне разом із ним. */
export class AnalyticsBridge {
  private static connectedTitles: ChannelTitlesService | null = null;

  static connect(titles: ChannelTitlesService): void {
    AnalyticsBridge.connectedTitles = titles;
  }

  static get titles(): ChannelTitlesService {
    if (!AnalyticsBridge.connectedTitles) throw new Error("AnalyticsModule ще не піднявся — аналітика недоступна");
    return AnalyticsBridge.connectedTitles;
  }
}
