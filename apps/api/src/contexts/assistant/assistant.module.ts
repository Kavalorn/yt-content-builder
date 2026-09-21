import { Module } from "@nestjs/common";
import { SessionsController } from "./interface/http/sessions.controller";

/**
 * Контекст помічника.
 *
 * Модуль тонкий навмисно: усе, що всередині, — звичайні модулі й класи, а не
 * провайдери. Виклик моделі йде з кроку конвеєра, а не з HTTP-запиту, тож
 * впроваджувати тут нема чого; Nest потрібен лише заради двох маршрутів
 * перегляду стрічок.
 */
@Module({ controllers: [SessionsController] })
export class AssistantModule {}
