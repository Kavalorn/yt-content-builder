import { Module } from "@nestjs/common";
import { AssistantModule } from "../assistant/public-api";
import { LibraryModule } from "../library/public-api";
import { MediaModule } from "../media/public-api";
import { FilesController } from "./interface/http/files.controller";
import { DraftsController } from "./interface/http/drafts.controller";
import { JobsController } from "./interface/http/jobs.controller";
import { StepsController } from "./interface/http/steps.controller";
import { MetaController } from "./interface/http/meta.controller";
import { AppsController } from "./interface/http/apps.controller";
import { PresetsController } from "./interface/http/presets.controller";

/**
 * Контекст виробництва — ядро застосунку.
 *
 * Задача та її кроки, черга зі смугами, журнал і жива стрічка, прибирання,
 * прогноз часу. Решта контекстів або постачають йому вміння (моделі, рушії,
 * бібліотека), або живуть із його результату (публікація).
 */
@Module({
  imports: [AssistantModule, LibraryModule, MediaModule],
  controllers: [
    JobsController,
    StepsController,
    DraftsController,
    MetaController,
    FilesController,
    AppsController,
    PresetsController,
  ],
})
export class ProductionModule {}
