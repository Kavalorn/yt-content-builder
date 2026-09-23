import { Module } from "@nestjs/common";
import { ClaudeModelsController } from "./interface/http/claude.controller";
import { SessionsController } from "./interface/http/sessions.controller";

/**
 * Контекст помічника.
 *
 * Модуль тонкий навмисно: усе, що всередині, — звичайні модулі й класи, а не
 * провайдери. Виклик моделі йде з кроку конвеєра, а не з HTTP-запиту, тож
 * впроваджувати тут нема чого; Nest потрібен лише заради маршрутів перегляду
 * стрічок і звірки моделей підписки з Claude Code.
 */
@Module({ controllers: [SessionsController, ClaudeModelsController] })
export class AssistantModule {}
