import { Module, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ApiExceptionFilter } from "./platform/http/errors";
import { assertProjects } from "./platform/config";
import { logger } from "./platform/logging";
import { AnalyticsModule } from "./contexts/analytics/analytics.module";
import { AssistantModule } from "./contexts/assistant/assistant.module";
import { LibraryModule } from "./contexts/library/library.module";
import { MediaModule } from "./contexts/media/media.module";
import { ProductionModule } from "./contexts/production/production.module";
import { PublishingModule } from "./contexts/publishing/publishing.module";
import { ResearchModule } from "./contexts/research/research.module";
import { SettingsModule } from "./contexts/settings/settings.module";
import { watchChannel } from "./contexts/analytics/public-api";
import { watchClaudeModels, watchLimits } from "./contexts/assistant/public-api";
import { stopAllServices, stopStudio } from "./contexts/media/public-api";
import { seedSpentToday, watchAbTests } from "./contexts/publishing/public-api";
import {
  closeInterruptedNewsSweeps,
  closeInterruptedSweeps,
  seedSources,
  watchNews,
  watchTrends,
} from "./contexts/research/public-api";
import { backfillSteps, resumeInterrupted } from "./contexts/production/public-api";

/** Фон не вмикається, коли сервер підняли заради знімків договору чи тестів. */
export const WORKERS_ON = process.env.YCB_NO_WORKERS !== "1";

/**
 * Застосунок — це список контекстів.
 *
 * Кожен із них тримає свої маршрути, свої таблиці й свої правила; тут лише
 * складання та фонова робота, яка належить не одному з них, а процесу.
 */
@Module({
  imports: [
    ProductionModule,
    MediaModule,
    AssistantModule,
    LibraryModule,
    PublishingModule,
    ResearchModule,
    AnalyticsModule,
    SettingsModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: ApiExceptionFilter }],
})
export class AppModule implements OnApplicationBootstrap, OnApplicationShutdown {
  /**
   * Те, що раніше стояло в кінці `server.ts`.
   *
   * Порядок збережено: спершу підняти перервані задачі, потім сторожі лімітів,
   * трендів і новин. Кожен із них — інтервал із `unref`, тож процес вони не
   * тримають.
   */
  onApplicationBootstrap(): void {
    // Догін кроків — до всього іншого: черга бере рядок кроку як обов'язковий.
    backfillSteps();
    // Догін витраченої сьогодні квоти: одноразовий, сам себе позначає зробленим.
    seedSpentToday();

    const problems = assertProjects();
    if (problems.length) {
      logger.warn("проблеми з оточенням:", "Bootstrap");
      for (const p of problems) logger.warn("   " + p, "Bootstrap");
    }

    if (!WORKERS_ON) {
      logger.log("фонові сторожі вимкнені (YCB_NO_WORKERS=1)", "Bootstrap");
      return;
    }

    resumeInterrupted();
    watchLimits();
    // Моделі підписки — звірити з Claude Code і, якщо він відстав, оновити.
    watchClaudeModels();
    closeInterruptedSweeps();
    watchTrends();
    seedSources();
    closeInterruptedNewsSweeps();
    watchNews();
    watchChannel();
    // Підсумки A/B-тестів, чиї два тижні минули: що лишилось на відео.
    watchAbTests();
  }

  /**
   * Сервіси моделей і Studio — діти цього процесу.
   *
   * Пережити його вони не мають: інакше наступний старт знайде порт зайнятим
   * процесом, про який уже ніхто не знає, а відеокарту тримала б модель,
   * завантажена для задачі, якої більше немає.
   */
  onApplicationShutdown(): void {
    stopAllServices();
    stopStudio();
  }
}
