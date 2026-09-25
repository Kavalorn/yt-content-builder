import { Injectable } from "@nestjs/common";
import { SettingsService } from "../../../settings/public-api";
import type { ClaudeCatalogSnapshot, ClaudeUpdateRecord } from "../../domain/claude-code/claude-catalog-snapshot";
import type { ClaudeCatalogRepository } from "../../domain/ports/claude-catalog.port";

const SNAPSHOT_KEY = "claude_models";
const LAST_UPDATE_KEY = "claude_update_last";

/** Не прочитали — `undefined`: наступне звернення спробує знову. */
type Cached<T> = T | null | undefined;

/** Остання звірка з Claude Code — у налаштуваннях, щоб після перезапуску панель не чекала CLI. */
@Injectable()
export class SettingsClaudeCatalogRepository implements ClaudeCatalogRepository {
  private cachedSnapshot: Cached<ClaudeCatalogSnapshot>;
  private cachedLastUpdate: Cached<ClaudeUpdateRecord>;

  constructor(private readonly settings: SettingsService) {}

  snapshot(): ClaudeCatalogSnapshot | null {
    if (this.cachedSnapshot === undefined) this.cachedSnapshot = this.load(SNAPSHOT_KEY);
    return this.cachedSnapshot ?? null;
  }

  saveSnapshot(snapshot: ClaudeCatalogSnapshot): void {
    this.cachedSnapshot = snapshot;
    this.settings.set(SNAPSHOT_KEY, JSON.stringify(snapshot));
  }

  lastUpdate(): ClaudeUpdateRecord | null {
    if (this.cachedLastUpdate === undefined) this.cachedLastUpdate = this.load(LAST_UPDATE_KEY);
    return this.cachedLastUpdate ?? null;
  }

  saveLastUpdate(record: ClaudeUpdateRecord): void {
    this.cachedLastUpdate = record;
    this.settings.set(LAST_UPDATE_KEY, JSON.stringify(record));
  }

  private load<T>(key: string): Cached<T> {
    let raw: string | null;
    try {
      raw = this.settings.get(key);
    } catch {
      return undefined;
    }
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
}
