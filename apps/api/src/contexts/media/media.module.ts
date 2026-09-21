import { Module } from "@nestjs/common";
import { StudioController } from "./interface/http/studio.controller";
import { VoicesController } from "./interface/http/voices.controller";

/** Контекст генерації медіа: Python-сервіси, Remotion Studio, голоси. */
@Module({ controllers: [StudioController, VoicesController] })
export class MediaModule {}
