import { Body, Controller, Delete, Get, HttpCode, Param, Post } from "@nestjs/common";
import type { MemeHunt } from "@ycb/contracts";
import { bad } from "../../../../platform/http/errors";
import { MemeHuntService } from "../../application/meme-hunt.service";

/** Відмова правил — 400 з їхнім текстом, а не 500. */
async function guarded<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw bad(error instanceof Error ? error.message : String(error));
  }
}

/** Пошук мемів за запитом — у наборі мемів на сторінці бібліотеки. */
@Controller("api/library/:set/meme-hunts")
export class MemeHuntsController {
  constructor(private readonly hunts: MemeHuntService) {}

  @Get()
  list(@Param("set") set: string): Promise<MemeHunt[]> {
    return this.hunts.list(set);
  }

  @Post()
  @HttpCode(200)
  start(@Param("set") set: string, @Body() body: { prompt?: unknown }): Promise<MemeHunt[]> {
    return guarded(async () => {
      await this.hunts.start(set, body?.prompt);
      return this.hunts.list(set);
    });
  }

  /** Закрити підсумок чи зупинити пошук; уже додане лишається в наборі. */
  @Delete(":hunt")
  remove(@Param("set") set: string, @Param("hunt") id: string): Promise<MemeHunt[]> {
    return guarded(async () => {
      await this.hunts.dismiss(set, id);
      return this.hunts.list(set);
    });
  }
}
