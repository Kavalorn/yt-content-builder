import { Injectable, Logger } from "@nestjs/common";
import { sleep } from "../../../../platform/runtime";
import { AssistantOptions } from "../assistant.options";
import type { ClaudeCatalogSnapshot } from "../../domain/claude-code/claude-catalog-snapshot";
import type { ClaudeRegistry } from "../../domain/claude-code/claude-registry";
import { ClaudeSubscriptionCatalog } from "../../domain/claude-code/claude-subscription-catalog";
import type { BinaryStamp, CliModels } from "../../domain/claude-code/cli-models";
import { ClaudeCatalogRepository } from "../../domain/ports/claude-catalog.port";
import { ClaudeCodeInstallation } from "../../domain/ports/claude-code-installation.port";

const STALE_ANSWER_RETRIES = 2;
const STALE_ANSWER_PAUSE_MS = 8_000;

export const LIVE_CATALOG_OFF = "звіряння з Claude Code тут вимкнене (YCB_NO_LIVE_CATALOG)";

/**
 * Звірка списку моделей підписки з установленим Claude Code. Одна на процес
 * за раз: кнопка, натиснута під час планової, чекає на ту саму.
 */
@Injectable()
export class ClaudeCatalogSync {
  private readonly logger = new Logger("Models");
  private running: Promise<void> | null = null;
  private lastError: string | null = null;

  constructor(
    private readonly options: AssistantOptions,
    private readonly installation: ClaudeCodeInstallation,
    private readonly repository: ClaudeCatalogRepository,
  ) {}

  get inProgress(): boolean {
    return this.running !== null;
  }

  get error(): string | null {
    return this.lastError;
  }

  check(): Promise<void> {
    if (!this.options.liveCatalog) {
      this.lastError = LIVE_CATALOG_OFF;
      return Promise.resolve();
    }
    this.running ??= this.sync().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async sync(): Promise<void> {
    try {
      const version = await this.installation.version();
      const binary = await this.installation.locateBinary();
      const snapshot: ClaudeCatalogSnapshot = {
        checkedAt: Date.now(),
        version,
        cli: await this.askModels(version),
        registry: await this.registryFor(binary),
        binary,
      };
      this.repository.saveSnapshot(snapshot);
      this.lastError = null;
      this.logSnapshot(snapshot);
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : String(error);
      this.logger.warn(`не вдалось звірити моделі з Claude Code: ${this.lastError}`);
    }
  }

  /** Реєстр перечитується з файлу CLI, лише коли сам файл змінився. */
  private async registryFor(binary: BinaryStamp | null): Promise<ClaudeRegistry | null> {
    const before = this.repository.snapshot();
    const known = before?.registry ?? null;
    if (!binary || (known && ClaudeCatalogSync.sameBinary(binary, before?.binary))) return known;

    try {
      return await this.installation.readRegistry(binary.file);
    } catch (error) {
      this.logger.warn(`реєстр моделей Claude Code не прочитався: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  }

  /** Щойно оновлений CLI перші секунди відповідає із застарілих налаштувань акаунта. */
  private async askModels(version: string | null): Promise<CliModels> {
    let cli = await this.installation.listModels();
    for (let i = 0; i < STALE_ANSWER_RETRIES && new ClaudeSubscriptionCatalog(cli, null, version).isStale(); i++) {
      await sleep(STALE_ANSWER_PAUSE_MS);
      cli = await this.installation.listModels();
    }
    return cli;
  }

  private logSnapshot({ version, cli }: ClaudeCatalogSnapshot): void {
    const waiting = cli.unavailable.map((m) => m.displayName ?? m.value);
    this.logger.log(
      `моделі Claude Code ${version ?? "?"}: ${cli.models.map((m) => m.value).join(", ")}` +
        (waiting.length ? `; чекають: ${waiting.join(", ")}` : ""),
    );
  }

  private static sameBinary(a: BinaryStamp, b: BinaryStamp | null | undefined): boolean {
    return !!b && a.file === b.file && a.size === b.size && a.mtimeMs === b.mtimeMs;
  }
}
