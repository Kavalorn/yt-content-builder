import { Module } from "@nestjs/common";
import { PythonServiceClient } from "./infrastructure/python/python-service.client";
import { PythonServiceProcesses } from "./infrastructure/python/python-service.processes";
import { RemotionStudio } from "./infrastructure/remotion/remotion-studio";
import { StudioController } from "./interface/http/studio.controller";
import { VoicesController } from "./interface/http/voices.controller";

/** Контекст генерації медіа: Python-сервіси (озвучка, музика), черга до відеокарти, Remotion. */
@Module({
  controllers: [StudioController, VoicesController],
  providers: [PythonServiceProcesses, PythonServiceClient, RemotionStudio],
  exports: [PythonServiceClient, RemotionStudio],
})
export class MediaModule {}
