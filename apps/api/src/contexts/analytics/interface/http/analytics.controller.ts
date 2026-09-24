import { Body, Controller, Get, HttpCode, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { ANALYTICS_PERIODS, type AnalyticsPeriod } from "@ycb/contracts";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { board, refresh, videoDetail } from "../../public-api";

/**
 * Аналітика каналу: дивитись і оновлювати.
 *
 * `GET` не ходить у мережу взагалі — це підрахунок над уже зібраним, і коштує
 * він нуль. `POST` знімає лічильники (квота Data API) і запускає завантаження
 * аналітики, тому лишається окремою свідомою дією, а не побічним ефектом
 * відкривання сторінки.
 *
 * `channel` — чий канал. Без нього — обраний. `period` — за скільки днів
 * рахувати: 7, 28, 90, 365 або `all`; без нього — 28, як і в YouTube Studio.
 */
@Controller("api/analytics")
export class AnalyticsController {
  @Get()
  board(@Req() req: Request) {
    const query = qs(req);
    const period = query.get("period") ?? "28";
    if (!ANALYTICS_PERIODS.includes(period as AnalyticsPeriod)) {
      throw bad(`проміжок — один із ${ANALYTICS_PERIODS.join(", ")}`);
    }
    return board(query.get("channel"), period as AnalyticsPeriod);
  }

  /** Одне відео: старт, утримання, джерела, дні від виходу. */
  @Get("videos/:id")
  async video(@Param("id") id: string) {
    const detail = await videoDetail(id);
    if (!detail) throw bad("такого відео серед відео каналів немає", 404);
    return detail;
  }

  /**
   * Зняти лічильники просто зараз і почати забирати аналітику.
   *
   * Відповідь — після лічильників (секунда-дві): показувати весь цей час старі
   * числа зі словом «оновлюю» було б гірше, ніж зачекати. Аналітика йде далі
   * у фоні — сторінка бачить це з `deep.running`.
   */
  @Post("sweep")
  @HttpCode(200)
  async sweep(@Body() body: { channel?: string | null } | undefined) {
    try {
      return await refresh(body?.channel ?? null);
    } catch (error) {
      throw bad(error instanceof Error ? error.message : String(error));
    }
  }
}
