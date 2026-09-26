import { Injectable } from "@nestjs/common";
import type { ChannelBrief } from "../../../publishing/public-api";

/** За цей час людина або додала знайдене, або пішла. */
const TTL_MS = 30 * 60_000;

/**
 * Картки щойно знайдених каналів: `channels.list` за них уже заплачено, і
 * додавання не повинно коштувати вдруге.
 */
@Injectable()
export class DiscoveredChannels {
  private readonly cache = new Map<string, { at: number; brief: ChannelBrief }>();

  remember(briefs: ChannelBrief[]): void {
    const at = Date.now();
    for (const brief of briefs) this.cache.set(brief.id, { at, brief });
    for (const [id, entry] of this.cache) {
      if (at - entry.at > TTL_MS) this.cache.delete(id);
    }
  }

  /** `null` — треба питати Google. */
  recall(id: string): ChannelBrief | null {
    const entry = this.cache.get(id);
    if (!entry) return null;
    if (Date.now() - entry.at > TTL_MS) {
      this.cache.delete(id);
      return null;
    }
    return entry.brief;
  }
}
