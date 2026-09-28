import { Body, Controller, Delete, Get, HttpCode, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { InterestService } from "../../application/interest/interest.service";
import { errorMessage, ResearchOwner } from "./research-owner";

@Controller("api/interest")
export class InterestController {
  constructor(
    private readonly owners: ResearchOwner,
    private readonly interest: InterestService,
  ) {}

  /** Підрахунок над прочитаним, без мережі. `weeks` — скільки тижнів на графіку. */
  @Get()
  board(@Req() req: Request) {
    const params = qs(req);
    const weeks = Number(params.get("weeks"));
    return this.interest.board(this.owners.of(params.get("owner")), Number.isFinite(weeks) && weeks > 0 ? weeks : undefined);
  }

  /** Статті Вікіпедії, серед яких обирають ключ нової теми. */
  @Get("lookup")
  async lookup(@Req() req: Request) {
    try {
      return await this.interest.lookup(qs(req).get("q") ?? "");
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }

  /** Відповідь — після того, як історія теми прочитана: секунди, а не хвилини. */
  @Post("topics")
  @HttpCode(200)
  async add(@Body() body: { title?: unknown; wiki?: unknown; owner?: unknown } | undefined) {
    try {
      return await this.interest.add(this.owners.of(body?.owner), body ?? {});
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }

  @Delete("topics/:id")
  remove(@Param("id") id: string, @Req() req: Request) {
    const topic = Number(id);
    if (!Number.isInteger(topic)) throw bad("такої теми немає", 404);
    this.interest.remove(this.owners.of(qs(req).get("owner")), topic);
    return { ok: true };
  }

  @Post("refresh")
  @HttpCode(200)
  async refresh(@Body() body: { owner?: unknown } | undefined) {
    try {
      return await this.interest.refresh(this.owners.of(body?.owner));
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }
}
