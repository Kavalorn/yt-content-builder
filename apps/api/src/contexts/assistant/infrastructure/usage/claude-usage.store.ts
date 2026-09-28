import { Injectable, Logger } from "@nestjs/common";
import { SettingsService } from "../../../settings/public-api";
import { SubscriptionUsage, type SubscriptionUsageSnapshot } from "../../domain/usage/subscription-usage";

/**
 * Останній відомий стан лімітів підписки Claude — у налаштуваннях, щоб
 * пережити перезапуск: після нього до першого виклику Claude інакше не було б
 * жодних цифр.
 */
@Injectable()
export class ClaudeUsageStore {
  private readonly logger = new Logger(ClaudeUsageStore.name);

  constructor(private readonly settings: SettingsService) {}

  snapshot(): SubscriptionUsageSnapshot | null {
    return SubscriptionUsage.parse(this.settings.get(SubscriptionUsage.KEY));
  }

  /** З потоку кожного виклику — тож збій тут не має права зірвати сам виклик. */
  observe(info: unknown): void {
    try {
      const prev = this.snapshot();
      const next = SubscriptionUsage.merge(prev, info, Date.now());
      if (next && next !== prev) this.settings.set(SubscriptionUsage.KEY, SubscriptionUsage.serialize(next));
    } catch (error) {
      this.logger.warn(`ліміти Claude не записались: ${String(error)}`);
    }
  }
}
