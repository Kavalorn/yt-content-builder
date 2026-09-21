import { Module } from "@nestjs/common";
import { FilesController } from "./interface/http/files.controller";
import { JobsController } from "./interface/http/jobs.controller";
import { MetaController } from "./interface/http/meta.controller";

/**
 * Контекст виробництва — ядро застосунку.
 *
 * Задача та її кроки, черга зі смугами, журнал і жива стрічка, прибирання,
 * прогноз часу. Решта контекстів або постачають йому вміння (моделі, рушії,
 * бібліотека), або живуть із його результату (публікація).
 */
@Module({ controllers: [JobsController, MetaController, FilesController] })
export class ProductionModule {}
