import { Controller, Delete, Get } from "@nestjs/common";
import { stopStudio, studioStatus, studioUrl } from "../../public-api";

/**
 * Remotion Studio: чи піднятий і з якої аппи, а також «загасити».
 *
 * Підіймає його маршрут задачі (`POST /api/jobs/:id/studio`), а не цей: Studio
 * бачить лише ту відео-аппу, з якої запущений, а яка аппа в задачі, знає
 * контекст виробництва. Приймати тут шлях до теки означало б запускати процес
 * там, куди вкаже запит.
 */
@Controller("api/studio")
export class StudioController {
  @Get()
  async status() {
    return studioStatus();
  }

  @Delete()
  stop() {
    stopStudio();
    return { running: false, url: studioUrl() };
  }
}
