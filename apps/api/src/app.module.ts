import { Module, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ApiExceptionFilter } from "./platform/http/errors";
import { assertProjects } from "./platform/config";
import { AssistantModule } from "./contexts/assistant/assistant.module";
import { LibraryModule } from "./contexts/library/library.module";
import { MediaModule } from "./contexts/media/media.module";
import { ProductionModule } from "./contexts/production/production.module";
import { PublishingModule } from "./contexts/publishing/publishing.module";
import { ResearchModule } from "./contexts/research/research.module";
import { SettingsModule } from "./contexts/settings/settings.module";
import { watchLimits } from "./contexts/assistant/public-api";
import { stopAllServices, stopStudio } from "./contexts/media/public-api";
import {
  closeInterruptedNewsSweeps,
  closeInterruptedSweeps,
  seedSources,
  watchNews,
  watchTrends,
} from "./contexts/research/public-api";
import { resumeInterrupted } from "./contexts/production/public-api";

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
    const problems = assertProjects();
    if (problems.length) {
      console.error("⚠️  проблеми з оточенням:");
      for (const p of problems) console.error("   " + p);
    }

    if (!WORKERS_ON) {
      console.log("фонові сторожі вимкнені (YCB_NO_WORKERS=1)");
      return;
    }

    resumeInterrupted();
    watchLimits();
    closeInterruptedSweeps();
    watchTrends();
    seedSources();
    closeInterruptedNewsSweeps();
    watchNews();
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
