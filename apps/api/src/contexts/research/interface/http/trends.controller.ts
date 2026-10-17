import { All, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { ChannelDiscoveryService } from "../../application/trends/channel-discovery.service";
import { TrendBoardService, type BoardFilters } from "../../application/trends/trend-board.service";
import { TrendFollowService } from "../../application/trends/trend-follow.service";
import { TrendSweepService } from "../../application/trends/trend-sweep.service";
import { TrendScoring } from "../../domain/trends/score";
import { errorMessage, ResearchOwner } from "./research-owner";

@Controller("api/trends")
export class TrendsController {
  constructor(
    private readonly owners: ResearchOwner,
    private readonly boards: TrendBoardService,
    private readonly follows: TrendFollowService,
    private readonly sweeps: TrendSweepService,
    private readonly discovery: ChannelDiscoveryService,
  ) {}

  /** Підрахунок над зібраним обходом, без мережі. `channel` — фільтр за чужим каналом зі списку. */
  @All()
  board(@Req() req: Request) {
    const params = qs(req);
    const number = (name: string): number | undefined => {
      const raw = params.get(name);
      if (raw === null) return undefined;
      const value = Number(raw);
      return Number.isFinite(value) ? value : undefined;
    };
    const shorts = params.get("shorts");
    const sort = params.get("sort");
    const dir = params.get("dir");

    const filters: BoardFilters = {
      days: number("days"),
      shorts: shorts === "all" || shorts === "only" || shorts === "none" ? shorts : undefined,
      // Незнайомий порядок — типовий: вкладка, відкрита до оновлення, може попросити те, чого вже немає.
      sort: TrendScoring.isSortKey(sort) ? sort : undefined,
      dir: dir === "asc" || dir === "desc" ? dir : undefined,
      channelId: params.get("channel") ?? undefined,
      minOutlier: number("minOutlier"),
      q: params.get("q") ?? undefined,
      withHidden: params.get("hidden") === "1",
      limit: number("limit"),
      offset: number("offset"),
    };
    return this.boards.board(this.owners.of(params.get("owner")), filters);
  }

  /** Відповідь — після обходу: порожня дошка весь цей час нічого б не показала. */
  @Post("sweep")
  @HttpCode(200)
  async sweep(@Body() body: { owner?: unknown } | undefined) {
    try {
      return await this.sweeps.sweep(this.owners.of(body?.owner), "hand");
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }

  /** Сторінка видачі — безкоштовно; `search.list` за сто одиниць — лише з `paid: true`. */
  @Post("discover")
  @HttpCode(200)
  async discover(@Body() body: { query?: string; paid?: unknown; owner?: unknown }) {
    try {
      return await this.discovery.discover(this.owners.of(body?.owner), body?.query ?? "", { paid: body?.paid === true });
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }

  @Get("channels")
  channels(@Req() req: Request) {
    return this.boards.channels(this.owners.of(qs(req).get("owner")));
  }

  @Post("channels")
  @HttpCode(200)
  async follow(@Body() body: { query?: string; owner?: unknown }) {
    try {
      return await this.follows.follow(this.owners.of(body?.owner), body?.query ?? "");
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }

  /** Список конкурентів іншого нашого каналу; приховане в кожного своє. */
  @Post("copy")
  @HttpCode(200)
  copy(@Body() body: { from?: unknown; owner?: unknown }) {
    const owner = this.owners.of(body?.owner);
    const from = typeof body?.from === "string" ? body.from : "";
    if (!from || from === owner) throw bad("вкажіть інший канал, чий список узяти");
    return { added: this.follows.copy(from, owner) };
  }

  /** Вимкнений канал лишається в списку зі своєю історією, але в обхід не йде. */
  @Patch("channels/:id")
  toggleChannel(@Param("id") id: string, @Body() body: { enabled?: unknown; owner?: unknown }) {
    if (typeof body?.enabled !== "boolean") throw bad("потрібне поле enabled");
    this.follows.toggle(this.owners.of(body.owner), id, body.enabled);
    return { ok: true };
  }

  @Delete("channels/:id")
  unfollow(@Param("id") id: string, @Req() req: Request) {
    this.follows.unfollow(this.owners.of(qs(req).get("owner")), id);
    return { ok: true };
  }

  @Patch("videos/:id")
  hideVideo(@Param("id") id: string, @Body() body: { hidden?: unknown; owner?: unknown }) {
    if (typeof body?.hidden !== "boolean") throw bad("потрібне поле hidden");
    this.follows.hide(this.owners.of(body.owner), id, body.hidden);
    return { ok: true };
  }
}
