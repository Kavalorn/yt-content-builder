import { Body, Controller, Get, Patch, Post } from "@nestjs/common";
import type { ClaudeCatalogState } from "@ycb/contracts";
import { ClaudeCatalogSync } from "../../application/claude-code/claude-catalog.sync";
import { ClaudeCodeUpdater } from "../../application/claude-code/claude-code.updater";
import { ClaudeSubscriptionService } from "../../application/claude-code/claude-subscription.service";

/**
 * Звірка займає секунди, і кнопка чекає на результат. Оновлення — хвилини,
 * тож запит лише запускає його, а панель стежить за `updating`.
 */
@Controller("api/models/claude")
export class ClaudeModelsController {
  constructor(
    private readonly subscription: ClaudeSubscriptionService,
    private readonly sync: ClaudeCatalogSync,
    private readonly updater: ClaudeCodeUpdater,
  ) {}

  @Get()
  state(): ClaudeCatalogState {
    return this.subscription.state();
  }

  @Post("check")
  async check(): Promise<ClaudeCatalogState> {
    await this.sync.check();
    return this.subscription.state();
  }

  @Post("update")
  update(): ClaudeCatalogState & { note?: string } {
    const { note } = this.updater.start();
    return note ? { ...this.subscription.state(), note } : this.subscription.state();
  }

  @Patch()
  settings(@Body() body: { autoUpdate?: unknown }): ClaudeCatalogState {
    if (typeof body?.autoUpdate === "boolean") this.subscription.setAutoUpdate(body.autoUpdate);
    return this.subscription.state();
  }
}
