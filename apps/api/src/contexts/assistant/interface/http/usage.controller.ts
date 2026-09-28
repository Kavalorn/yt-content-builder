import { Body, Controller, Get, HttpCode, Post, Put } from "@nestjs/common";
import type { UsagePanel } from "@ycb/contracts";
import { bad } from "../../../../platform/http/errors";
import { UsagePanelService } from "../../application/usage/usage-panel.service";

/** Приладова панель: баланс OpenRouter і ліміти підписки Claude. */
@Controller("api/usage")
export class UsageController {
  constructor(private readonly usage: UsagePanelService) {}

  @Get()
  panel(): Promise<UsagePanel> {
    return this.usage.panel();
  }

  /** Короткий виклик Haiku — кілька токенів підписки; лише кнопкою. */
  @Post("claude/refresh")
  @HttpCode(200)
  refresh(): Promise<UsagePanel> {
    return this.usage.refreshClaude();
  }

  @Put("claude/subscription")
  subscription(@Body() body: { ends?: unknown }): Promise<UsagePanel> {
    try {
      this.usage.setSubscriptionEnds(body?.ends ?? null);
    } catch (error) {
      throw bad(error instanceof Error ? error.message : String(error));
    }
    return this.usage.panel();
  }
}
