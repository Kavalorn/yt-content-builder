import { Body, Controller, Get, Patch, Post } from "@nestjs/common";
import {
  checkClaudeModels,
  claudeCatalogState,
  setClaudeAutoUpdate,
  startClaudeUpdate,
} from "../../application/claude-models";

/**
 * Моделі підписки Claude: що звірено з Claude Code і що з оновленням.
 *
 * Звірку можна попросити позачергово — вона займає секунди, і кнопка чекає на
 * результат. Оновлення — ні: `claude update` тягне кілька десятків мегабайтів,
 * тож запит лише запускає його, а панель дивиться на `updating`, поки воно йде.
 */
@Controller("api/models/claude")
export class ClaudeModelsController {
  @Get()
  state() {
    return claudeCatalogState();
  }

  @Post("check")
  async check() {
    await checkClaudeModels();
    return claudeCatalogState();
  }

  @Post("update")
  update() {
    const { note } = startClaudeUpdate();
    return note ? { ...claudeCatalogState(), note } : claudeCatalogState();
  }

  @Patch()
  settings(@Body() body: { autoUpdate?: unknown }) {
    if (typeof body?.autoUpdate === "boolean") setClaudeAutoUpdate(body.autoUpdate);
    return claudeCatalogState();
  }
}
