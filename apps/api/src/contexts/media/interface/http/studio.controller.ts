import { Controller, Delete, Get } from "@nestjs/common";
import { RemotionStudio, type StudioStatus } from "../../infrastructure/remotion/remotion-studio";

/**
 * Підіймає Studio маршрут задачі (`POST /api/jobs/:id/studio`): чия тека в
 * задачі, знає виробництво, а шлях із запиту означав би процес там, куди вкажуть.
 */
@Controller("api/studio")
export class StudioController {
  constructor(private readonly studio: RemotionStudio) {}

  @Get()
  status(): Promise<StudioStatus> {
    return this.studio.status();
  }

  @Delete()
  stop() {
    this.studio.stop();
    return { running: false, url: this.studio.url() };
  }
}
