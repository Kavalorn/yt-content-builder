import { Module } from "@nestjs/common";
import { ThumbsController } from "./interface/http/thumbs.controller";
import { TracksController } from "./interface/http/tracks.controller";

/** Контекст бібліотеки: підкладки, пісочниця мініатюр, еталони стилю. */
@Module({ controllers: [TracksController, ThumbsController] })
export class LibraryModule {}
