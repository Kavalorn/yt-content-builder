import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common";
import { ANALYTICS_PERIODS, type AnalyticsPeriod } from "@ycb/contracts";
import { bad } from "../../../../platform/http/errors";
import { BoardService } from "../../application/board.service";
import { ChannelSweepService } from "../../application/sweep/channel-sweep.service";
import { VideoDetailService } from "../../application/video-detail.service";

/**
 * `GET` не ходить у мережу — це підрахунок над зібраним. `POST sweep` витрачає
 * квоту Data API, тому лишається окремою свідомою дією. Без `channel` — обраний канал.
 */
@Controller("api/analytics")
export class AnalyticsController {
  constructor(
    private readonly boards: BoardService,
    private readonly details: VideoDetailService,
    private readonly sweeps: ChannelSweepService,
  ) {}

  @Get()
  board(@Query("channel") channel?: string, @Query("period") period = "28") {
    if (!ANALYTICS_PERIODS.includes(period as AnalyticsPeriod)) {
      throw bad(`проміжок — один із ${ANALYTICS_PERIODS.join(", ")}`);
    }
    return this.boards.board(channel ?? null, period as AnalyticsPeriod);
  }

  @Get("videos/:id")
  async video(@Param("id") id: string) {
    const detail = await this.details.detail(id);
    if (!detail) throw bad("такого відео серед відео каналів немає", 404);
    return detail;
  }

  /** Відповідь — після лічильників; аналітика йде далі у фоні (`deep.running`). */
  @Post("sweep")
  @HttpCode(200)
  async sweep(@Body() body: { channel?: string | null } | undefined) {
    try {
      return await this.sweeps.refresh(body?.channel ?? null);
    } catch (error) {
      throw bad(error instanceof Error ? error.message : String(error));
    }
  }
}
