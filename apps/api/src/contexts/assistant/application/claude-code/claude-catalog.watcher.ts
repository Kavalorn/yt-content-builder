import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { AssistantOptions } from "../assistant.options";
import { ClaudeSubscriptionCatalog } from "../../domain/claude-code/claude-subscription-catalog";
import { ClaudeCatalogRepository } from "../../domain/ports/claude-catalog.port";
import { ClaudeCodeInstallation } from "../../domain/ports/claude-code-installation.port";
import { AssistantPreferences } from "../preferences/assistant-preferences";
import { ClaudeCatalogSync } from "./claude-catalog.sync";
import { ClaudeCodeUpdater } from "./claude-code.updater";

const FIRST_CHECK_DELAY_MS = 10_000;
const TICK_MS = 15 * 60_000;
const CHECK_EVERY_MS = 6 * 3_600_000;
/** Невдале оновлення не має молотити щочверть години. */
const UPDATE_EVERY_MS = 6 * 3_600_000;

/**
 * Нова модель з'являється в Anthropic без попередження, тож список звіряється
 * на старті й далі за розкладом. Якщо вийшла модель, якої цей CLI ще не вміє,
 * Claude Code оновлюється сам — інтерактивно його тут майже не запускають.
 */
@Injectable()
export class ClaudeCatalogWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger("Models");
  private readonly timers: NodeJS.Timeout[] = [];

  constructor(
    private readonly options: AssistantOptions,
    private readonly repository: ClaudeCatalogRepository,
    private readonly installation: ClaudeCodeInstallation,
    private readonly preferences: AssistantPreferences,
    private readonly sync: ClaudeCatalogSync,
    private readonly updater: ClaudeCodeUpdater,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.options.backgroundWorkers || !this.options.liveCatalog) return;
    this.timers.push(
      setTimeout(() => void this.tick(), FIRST_CHECK_DELAY_MS).unref(),
      setInterval(() => void this.tick(), TICK_MS).unref(),
    );
  }

  onApplicationShutdown(): void {
    for (const timer of this.timers) clearTimeout(timer);
  }

  private async tick(): Promise<void> {
    try {
      if (this.checkIsDue()) await this.sync.check();
      if (this.updateIsDue()) await this.updater.update();
    } catch (error) {
      this.logger.warn(`сторож моделей Claude Code: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private checkIsDue(): boolean {
    const snapshot = this.repository.snapshot();
    if (!snapshot || Date.now() - snapshot.checkedAt > CHECK_EVERY_MS) return true;
    return ClaudeSubscriptionCatalog.fromSnapshot(snapshot).isStale();
  }

  private updateIsDue(): boolean {
    const snapshot = this.repository.snapshot();
    const wanted = snapshot ? ClaudeSubscriptionCatalog.fromSnapshot(snapshot).wantedUpdate() : null;
    const last = this.repository.lastUpdate();
    const triedLately = !!last && Date.now() - last.at < UPDATE_EVERY_MS;
    return this.preferences.claudeAutoUpdate() && wanted !== null && !triedLately && !this.installation.isBusy();
  }
}
