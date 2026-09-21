import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
  Patch,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import {
  benchStatus,
  cancelGeneration,
  deleteTrack,
  listTracks,
  markFitting,
  musicPool,
  renameTrack,
  setMusicPool,
  startGeneration,
  startLonger,
} from "../../public-api";
import { retargetTrack, trackUsage } from "../../../production/public-api";
import { bad } from "../../../../platform/http/errors";
import { knownTracks } from "../../application/known-tracks";
import { qs } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

@Controller("api/tracks")
export class TracksController {
  /**
   * Каталог підкладок. До кожного треку додається, скільки задач на нього
   * посилаються: без цього видалення виглядало б безневинним рядком у списку.
   */
  @Get()
  async list(@Req() req: Request) {
    const needed = Number(qs(req).get("needed") ?? 0);
    const usage = trackUsage();
    const tracks = (needed > 0 ? markFitting(await listTracks(), needed) : await listTracks()).map(
      (t) => {
        const used = usage.get(t.path.toLowerCase());
        return { ...t, usedBy: used?.total ?? 0, activeUse: used?.active ?? 0 };
      },
    );
    return tracks;
  }

  @Patch()
  async rename(@Body() body: { path?: string; name?: string }) {
    if (!body.path || !body.name) throw bad("потрібні шлях і нове ім'я");

    const used = trackUsage().get(body.path.toLowerCase());
    if (used?.active) throw bad("трек зайнятий задачею, що в роботі");

    try {
      const to = await renameTrack(body.path, body.name);
      retargetTrack(body.path, to);
      setMusicPool(musicPool().map((p) => (p === body.path ? to : p)));
      return { ok: true, path: to };
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete()
  async remove(@Req() req: Request) {
    const target = qs(req).get("path");
    if (!target) throw bad("потрібен шлях треку");

    const used = trackUsage().get(target.toLowerCase());
    if (used?.active) throw bad("трек зайнятий задачею, що в роботі");

    try {
      await deleteTrack(target);
      setMusicPool(musicPool().filter((p) => p !== target));
      return { ok: true, usedBy: used?.total ?? 0 };
    } catch (error) {
      throw bad(message(error));
    }
  }

  /** Підкладки, відібрані для автовибору — одна на все господарство. */
  @Get("pool")
  pool() {
    return musicPool();
  }

  @Put("pool")
  async setPool(@Body() body: { tracks?: unknown }) {
    const pool = await knownTracks(body?.tracks);
    setMusicPool(pool);
    return pool;
  }

  /**
   * Верстак треків: старт, стан, зупинка.
   *
   * `longerThan` перемикає прогін на довшу версію названого треку: рецепт
   * (опис, темп, тональність, зерно) береться з нього, а далі це така сама
   * генерація. Верстак і стрічка спільні, тож і маршрут спільний: на
   * відеокарті все одно рівно одне місце.
   */
  @Get("bench")
  bench() {
    return benchStatus();
  }

  @Post("bench")
  @HttpCode(200)
  async startBench(
    @Body()
    body: {
      name?: string;
      prompt?: string;
      durationSec?: number;
      bpm?: number;
      vocal?: boolean;
      longerThan?: string;
    },
  ) {
    try {
      if (typeof body.longerThan === "string" && body.longerThan) {
        return await startLonger({
          source: body.longerThan,
          durationSec: Number(body.durationSec),
          prompt: body.prompt,
        });
      }

      return await startGeneration({
        name: body.name,
        prompt: body.prompt,
        durationSec: Number(body.durationSec),
        bpm: body.bpm,
        vocal: body.vocal,
      });
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete("bench")
  cancelBench() {
    cancelGeneration();
    return benchStatus();
  }
}
