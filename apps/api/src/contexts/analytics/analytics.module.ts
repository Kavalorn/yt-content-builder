import { Module } from "@nestjs/common";
import { AnalyticsController } from "./interface/http/analytics.controller";

/** Контекст аналітики власного каналу. */
@Module({ controllers: [AnalyticsController] })
export class AnalyticsModule {}
