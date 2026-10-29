import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from "@nestjs/common";
import type { LogoHunt } from "@ycb/contracts";
import { bad } from "../../../../platform/http/errors";
import { LIBRARY_HUNT, LogoHuntService } from "../../application/logo-hunt.service";

/** Відмова правил — 400 з їхнім текстом, а не 500. */
async function guarded<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw bad(error instanceof Error ? error.message : String(error));
  }
}

/**
 * Пошук інших знаків зі сторінки бібліотеки. Пошуки задачі видно тут же
 * (`?job=`), а починаються й застосовуються вони з її кроку: заміна там
 * правиться ще й у звіті кроку.
 */
@Controller("api/library/logo-hunts")
export class LogoHuntsController {
  constructor(private readonly hunts: LogoHuntService) {}

  @Get()
  list(@Query("job") job?: string): Promise<LogoHunt[]> {
    return this.hunts.list(job || null);
  }

  @Post()
  @HttpCode(200)
  start(@Body() body: { files?: unknown; note?: unknown }): Promise<LogoHunt[]> {
    return guarded(async () => {
      await this.hunts.start(await this.hunts.targetsOf(body?.files), body?.note, LIBRARY_HUNT);
      return this.hunts.list(null);
    });
  }

  @Post(":hunt/apply")
  @HttpCode(200)
  apply(@Param("hunt") id: string, @Body() body: { picks?: unknown; again?: unknown; note?: unknown }): Promise<LogoHunt[]> {
    return guarded(async () => {
      const hunt = await this.hunts.get(id);
      if (hunt?.jobId) throw new Error("пошук належить задачі — застосовується з її кроку");
      await this.hunts.apply(id, body?.picks, body?.again === true ? { owner: LIBRARY_HUNT, note: body.note } : null);
      return this.hunts.list(null);
    });
  }

  /** Пошук задачі теж закривається тут: звіту кроку закриття не стосується. */
  @Delete(":hunt")
  remove(@Param("hunt") id: string): Promise<LogoHunt[]> {
    return guarded(async () => {
      const hunt = await this.hunts.get(id);
      await this.hunts.dismiss(id);
      return this.hunts.list(hunt?.jobId ?? null);
    });
  }
}
