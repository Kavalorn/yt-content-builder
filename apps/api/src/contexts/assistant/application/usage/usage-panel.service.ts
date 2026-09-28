import { Injectable, Logger } from "@nestjs/common";
import type { UsagePanel } from "@ycb/contracts";
import os from "node:os";
import { SettingsService } from "../../../settings/public-api";
import { ClaudeCatalogRepository } from "../../domain/ports/claude-catalog.port";
import { ProviderKeyStore } from "../../domain/ports/provider-key-store.port";
import { SubscriptionEnd, SubscriptionUsage } from "../../domain/usage/subscription-usage";
import { ClaudeCodeCli } from "../../infrastructure/claude-code/claude-code.cli";
import { OpenRouterBalanceClient } from "../../infrastructure/provider-keys/openrouter-balance.client";
import { ClaudeUsageStore } from "../../infrastructure/usage/claude-usage.store";

const PROBE_TIMEOUT_MS = 90_000;

/**
 * Приладова панель: скільки лишилось грошей на OpenRouter і лімітів підписки
 * Claude.
 *
 * Ліміти Claude приходять самі з кожним викликом моделі в роботі. Оновити їх
 * просто так можна лише викликом моделі — найдешевшим: Haiku, без міркувань і
 * без інструментів, одне слово у відповідь. Це кілька токенів підписки, і
 * робиться лише кнопкою.
 */
@Injectable()
export class UsagePanelService {
  private readonly logger = new Logger(UsagePanelService.name);
  private probing: Promise<void> | null = null;

  constructor(
    private readonly usage: ClaudeUsageStore,
    private readonly cli: ClaudeCodeCli,
    private readonly keys: ProviderKeyStore,
    private readonly balance: OpenRouterBalanceClient,
    private readonly catalog: ClaudeCatalogRepository,
    private readonly settings: SettingsService,
  ) {}

  async panel(): Promise<UsagePanel> {
    const now = Date.now();
    const snapshot = this.usage.snapshot();
    return {
      openrouter: await this.openrouter(),
      claude: {
        plan: this.catalog.snapshot()?.cli.plan ?? null,
        status: snapshot?.status ?? null,
        fiveHour: SubscriptionUsage.current(snapshot?.fiveHour ?? null, now),
        sevenDay: SubscriptionUsage.current(snapshot?.sevenDay ?? null, now),
        observedAt: snapshot?.observedAt ?? null,
        subscriptionEnds: SubscriptionEnd.parse(this.settings.get(SubscriptionEnd.KEY)),
        refreshing: this.probing !== null,
      },
    };
  }

  /** Два натискання поспіль чекають один виклик, а не роблять два. */
  async refreshClaude(): Promise<UsagePanel> {
    this.probing ??= this.probe().finally(() => {
      this.probing = null;
    });
    await this.probing;
    return this.panel();
  }

  /** `null` — прибрати дату. Крива дата — помилка, а не мовчазне стирання. */
  setSubscriptionEnds(raw: unknown): void {
    if (raw === null || raw === "") {
      this.settings.set(SubscriptionEnd.KEY, "");
      return;
    }
    const date = SubscriptionEnd.parse(raw);
    if (!date) throw new Error("дата — у вигляді РРРР-ММ-ДД");
    this.settings.set(SubscriptionEnd.KEY, date);
  }

  private async openrouter(): Promise<UsagePanel["openrouter"]> {
    const key = this.keys.get("openrouter");
    if (!key) return null;
    try {
      return await this.balance.balance(key);
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }

  /** Ліміти знімає сам `ClaudeCodeCli` з потоку — тут лише привід для відповіді. */
  private async probe(): Promise<void> {
    try {
      await this.cli.run({
        prompt: "Reply with one word: ok",
        cwd: os.tmpdir(),
        model: "haiku",
        tools: [],
        settings: { alwaysThinkingEnabled: false },
        strictMcpConfig: true,
        timeoutMs: PROBE_TIMEOUT_MS,
      });
    } catch (error) {
      // Ліміт вичерпано — теж відповідь: подія про нього приходить і тоді.
      this.logger.warn(`ліміти Claude не оновились: ${String(error)}`);
    }
  }
}
