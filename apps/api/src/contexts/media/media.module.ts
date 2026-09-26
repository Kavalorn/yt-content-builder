import { Module } from "@nestjs/common";
import { ThumbGenerator } from "./application/thumb-generator";
import { PythonServiceClient } from "./infrastructure/python/python-service.client";
import { PythonServiceProcesses } from "./infrastructure/python/python-service.processes";
import { RemotionStudio } from "./infrastructure/remotion/remotion-studio";
import { StudioController } from "./interface/http/studio.controller";
import { VoicesController } from "./interface/http/voices.controller";

/** Контекст генерації медіа: Python-сервіси (озвучка, музика, мініатюри), черга до відеокарти, Remotion. */
@Module({
  controllers: [StudioController, VoicesController],
  providers: [PythonServiceProcesses, PythonServiceClient, RemotionStudio, ThumbGenerator],
  exports: [PythonServiceClient, RemotionStudio, ThumbGenerator],
})
export class MediaModule {}
