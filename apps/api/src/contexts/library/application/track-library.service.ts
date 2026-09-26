import { Injectable } from "@nestjs/common";
import { TrackSelection, type Track } from "../domain/track";
import { TrackCatalog } from "../infrastructure/tracks/track-catalog";
import { MusicPoolService } from "./music-pool.service";
import { TrackUsage } from "./ports/track-usage.port";

export type TrackView = Track & { usedBy: number; activeUse: number };

/** Каталог підкладок разом із тим, скільки задач на кожну посилаються: без цього видалення виглядало б безневинним. */
@Injectable()
export class TrackLibraryService {
  constructor(
    private readonly catalog: TrackCatalog,
    private readonly pool: MusicPoolService,
    private readonly usage: TrackUsage,
  ) {}

  async list(neededSec: number): Promise<TrackView[]> {
    const usage = this.usage.usage();
    const tracks = await this.catalog.list();
    return (neededSec > 0 ? TrackSelection.markFitting(tracks, neededSec) : tracks).map((t) => {
      const used = usage.get(t.path.toLowerCase());
      return { ...t, usedBy: used?.total ?? 0, activeUse: used?.active ?? 0 };
    });
  }

  async rename(path: string, name: string): Promise<string> {
    this.ensureIdle(path);
    const to = await this.catalog.rename(path, name);
    this.usage.retarget(path, to);
    this.pool.renamed(path, to);
    return to;
  }

  async remove(path: string): Promise<{ usedBy: number }> {
    const used = this.ensureIdle(path);
    await this.catalog.remove(path);
    this.pool.removed(path);
    return { usedBy: used?.total ?? 0 };
  }

  private ensureIdle(path: string) {
    const used = this.usage.usage().get(path.toLowerCase());
    if (used?.active) throw new Error("трек зайнятий задачею, що в роботі");
    return used;
  }
}
