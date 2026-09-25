import { Injectable } from "@nestjs/common";
import type { ClaudeCatalogState, ModelInfo } from "@ycb/contracts";
import { BUILTIN_CLAUDE_MODELS, BUILTIN_PRICED_AT } from "../../domain/claude-code/builtin-claude-models";
import { ClaudeSubscriptionCatalog } from "../../domain/claude-code/claude-subscription-catalog";
import { ClaudeCatalogRepository } from "../../domain/ports/claude-catalog.port";
import { AssistantPreferences } from "../preferences/assistant-preferences";
import { ClaudeCatalogSync } from "./claude-catalog.sync";
import { ClaudeCodeUpdater } from "./claude-code.updater";

/**
 * Моделі підписки Claude: звірені з Claude Code, а поки звірки не було —
 * вбудований список. Відмова CLI попереднього списку не стирає.
 */
@Injectable()
export class ClaudeSubscriptionService {
  constructor(
    private readonly repository: ClaudeCatalogRepository,
    private readonly sync: ClaudeCatalogSync,
    private readonly updater: ClaudeCodeUpdater,
    private readonly preferences: AssistantPreferences,
  ) {}

  /** Порожня відповідь — радше збій CLI, ніж підписка без жодної моделі. */
  models(): ModelInfo[] {
    const snapshot = this.repository.snapshot();
    const models = snapshot ? ClaudeSubscriptionCatalog.fromSnapshot(snapshot).models() : [];
    return models.length > 0 ? models : [...BUILTIN_CLAUDE_MODELS];
  }

  /** Звідки ціни підписки: з якої версії CLI і коли звірено. */
  pricedAt(): string {
    const snapshot = this.repository.snapshot();
    if (!snapshot) return BUILTIN_PRICED_AT;
    const day = new Date(snapshot.checkedAt).toLocaleDateString("uk-UA", { day: "numeric", month: "long" });
    return `реєстр Claude Code ${snapshot.version ?? "?"}, звірено ${day}`;
  }

  setAutoUpdate(on: boolean): void {
    this.preferences.setClaudeAutoUpdate(on);
  }

  state(): ClaudeCatalogState {
    const models = this.models();
    const snapshot = this.repository.snapshot();
    return {
      version: snapshot?.version ?? null,
      plan: snapshot?.cli.plan ?? null,
      checkedAt: snapshot?.checkedAt ?? null,
      error: this.sync.error,
      models: models.filter((m) => !m.unavailable).length,
      waiting: models.flatMap((m) => (m.unavailable ? [{ title: m.title, reason: m.unavailable }] : [])),
      autoUpdate: this.preferences.claudeAutoUpdate(),
      checking: this.sync.inProgress,
      updating: this.updater.inProgress,
      lastUpdate: this.repository.lastUpdate(),
    };
  }
}
