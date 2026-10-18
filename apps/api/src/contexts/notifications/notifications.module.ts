import { Module } from "@nestjs/common";
import { PublishingModule } from "../publishing/public-api";
import { ResearchModule } from "../research/public-api";
import { TelegramBot } from "./application/telegram-bot.service";
import { TelegramDelivery } from "./application/telegram-delivery.service";
import { TelegramLinkService } from "./application/telegram-link.service";
import { TelegramWatcher } from "./application/telegram.watcher";
import { TelegramSentRepository } from "./infrastructure/persistence/telegram-sent.repository";
import { TelegramSecretsStore } from "./infrastructure/telegram/telegram-secrets.store";
import { TelegramApi } from "./infrastructure/telegram/telegram.api";
import { TelegramController } from "./interface/http/telegram.controller";

/**
 * Контекст сповіщень: куди йде те, що варто знати не відкриваючи застосунок.
 * Поки — Telegram: нове з дзвіночків розвідки й задачі, що чекають людину.
 * Задачі приходять портом `WaitingJobs`, який реалізує виробництво.
 */
@Module({
  imports: [ResearchModule, PublishingModule],
  controllers: [TelegramController],
  providers: [
    TelegramApi,
    TelegramSecretsStore,
    TelegramSentRepository,
    TelegramLinkService,
    TelegramDelivery,
    TelegramBot,
    TelegramWatcher,
  ],
})
export class NotificationsModule {}
