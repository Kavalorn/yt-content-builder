import { Module, type OnApplicationBootstrap } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ApiExceptionFilter } from "./platform/http/errors";
import { assertProjects } from "./platform/config";
import { logger } from "./platform/logging";
import { DatabaseModule } from "./platform/database/database.module";
import { EventsModule } from "./platform/events/domain-events";
import { WORKERS_ON } from "./platform/workers";
import { AnalyticsModule } from "./contexts/analytics/public-api";
import { AssistantModule } from "./contexts/assistant/public-api";
import { LibraryModule } from "./contexts/library/public-api";
import { MediaModule } from "./contexts/media/public-api";
import { backfillSteps, ProductionModule, ProductionPortsModule, resumeInterrupted } from "./contexts/production/public-api";
import { PublishingModule } from "./contexts/publishing/public-api";
import { ResearchModule } from "./contexts/research/public-api";
import { SettingsModule } from "./contexts/settings/settings.module";

/**
 * Застосунок — це список контекстів.
 *
 * Кожен із них тримає свої маршрути, свої таблиці й свої правила; тут лише
 * складання та фонова робота, яка належить не одному з них, а процесу.
 */
@Module({
  imports: [
    DatabaseModule,
    EventsModule,
    ProductionPortsModule,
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
export class AppModule implements OnApplicationBootstrap {
  /** Фонова робота, ще не перенесена в хуки власних модулів контекстів. */
  onApplicationBootstrap(): void {
    // Догін кроків — до всього іншого: черга бере рядок кроку як обов'язковий.
    backfillSteps();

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
  }
}
