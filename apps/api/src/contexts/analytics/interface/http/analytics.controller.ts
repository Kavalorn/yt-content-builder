import { Controller, Get, HttpCode, Post } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { board, sweep } from "../../public-api";

/**
 * Аналітика каналу: дивитись і оновлювати.
 *
 * Два маршрути, і різниця між ними принципова. `GET` не ходить у мережу
 * взагалі — це підрахунок над уже зібраним, і коштує він нуль. `POST` витрачає
 * квоту, тому лишається окремою свідомою дією, а не побічним ефектом
 * відкривання сторінки.
 */
@Controller("api/analytics")
export class AnalyticsController {
  @Get()
  board() {
    return board();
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
  async sweep() {
    try {
      return await sweep();
    } catch (error) {
      throw bad(error instanceof Error ? error.message : String(error));
    }
  }
}
