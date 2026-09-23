import { Body, Controller, Get, HttpCode, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { board, sweep } from "../../public-api";

/**
 * Аналітика каналу: дивитись і оновлювати.
 *
 * Два маршрути, і різниця між ними принципова. `GET` не ходить у мережу
 * взагалі — це підрахунок над уже зібраним, і коштує він нуль. `POST` витрачає
 * квоту, тому лишається окремою свідомою дією, а не побічним ефектом
 * відкривання сторінки.
 *
 * `channel` — чий канал. Без нього — обраний.
 */
@Controller("api/analytics")
export class AnalyticsController {
  @Get()
  board(@Req() req: Request) {
    return board(qs(req).get("channel"));
  }

  /**
   * Зняти числа з YouTube просто зараз.
   *
   * Відповідь приходить після обходу, а не одразу: три запити — це секунда-дві,
   * і показувати весь цей час старі числа зі словом «оновлюю» було б гірше, ніж
   * просто зачекати.
   */
  @Post("sweep")
  @HttpCode(200)
  async sweep(@Body() body: { channel?: string | null } | undefined) {
    try {
      return await sweep(body?.channel ?? null);
    } catch (error) {
      throw bad(error instanceof Error ? error.message : String(error));
    }
  }
}
