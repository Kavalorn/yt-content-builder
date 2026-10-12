import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { ResearchError } from "../../application/research.error";
import { TitleCheckService, type TitleCheckInput } from "../../application/titles/title-check.service";
import { TitleIdeasService, type TitleIdeasInput } from "../../application/titles/title-ideas.service";
import { errorMessage, ResearchOwner } from "./research-owner";

@Controller("api/titles")
export class TitlesController {
  constructor(
    private readonly owners: ResearchOwner,
    private readonly titles: TitleIdeasService,
    private readonly checks: TitleCheckService,
  ) {}

  /** Тіло — те, що зараз у формі. Квоти YouTube не витрачає: чужі відео читаються через oEmbed. */
  @Post("ideas")
  @HttpCode(200)
  async ideas(@Body() body: Omit<TitleIdeasInput, "owner"> & { owner?: unknown }) {
    try {
      return await this.titles.ideas({ ...(body ?? {}), owner: this.owners.of(body?.owner) });
    } catch (error) {
      throw bad(errorMessage(error), error instanceof ResearchError ? error.status : 500);
    }
  }

  /** Оцінка назви з кутом — тим самим матеріалом форми, що й «10 назв». */
  @Post("check")
  @HttpCode(200)
  async check(@Body() body: TitleCheckInput) {
    try {
      return await this.checks.check(body ?? {});
    } catch (error) {
      throw bad(errorMessage(error), error instanceof ResearchError ? error.status : 500);
    }
  }
}
