import { Injectable } from "@nestjs/common";
import { TrackCatalog } from "../infrastructure/tracks/track-catalog";
import { MusicPoolStore } from "../infrastructure/persistence/music-pool.store";

/**
 * Відібрані для автовибору підкладки — одна добірка на все господарство. Нова
 * задача успадковує її копію, тож правка добірки не міняє музику у вже зробленому відео.
 */
@Injectable()
export class MusicPoolService {
  constructor(
    private readonly store: MusicPoolStore,
    private readonly catalog: TrackCatalog,
  ) {}

  pool(): string[] {
    return this.store.read();
  }

  async replace(paths: unknown): Promise<string[]> {
    const pool = await this.known(paths);
    this.store.write(pool);
    return pool;
  }

  /** Лише шляхи, що є в каталозі, — у написанні каталогу, без повторів. */
  async known(paths: unknown): Promise<string[]> {
    if (!Array.isArray(paths) || paths.length === 0) return [];
    const catalog = new Map((await this.catalog.list()).map((t) => [t.path.toLowerCase(), t.path]));
    const picked = paths
      .filter((p): p is string => typeof p === "string")
      .map((p) => catalog.get(p.toLowerCase()))
      .filter((p): p is string => Boolean(p));
    return [...new Set(picked)];
  }

  renamed(from: string, to: string): void {
    this.store.write(this.store.read().map((p) => (p === from ? to : p)));
  }

  removed(path: string): void {
    this.store.write(this.store.read().filter((p) => p !== path));
  }
}
