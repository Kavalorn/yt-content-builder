import { Body, Controller, Delete, Get, HttpCode, Post } from "@nestjs/common";
import { startStudio, stopStudio, studioStatus, studioUrl } from "../../public-api";
import { bad } from "../../../../platform/http/errors";

@Controller("api/studio")
export class StudioController {
  @Get()
  async status() {
    return studioStatus();
  }

  @Post()
  @HttpCode(200)
  async start(@Body() body: { slug?: string }) {
    try {
      return { running: true, url: await startStudio(body?.slug) };
    } catch (err) {
      throw bad((err as Error).message, 409);
    }
  }

  @Delete()
  stop() {
    stopStudio();
    return { running: false, url: studioUrl() };
  }
}
