import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { ResearchError } from "../../application/research.error";
import { TitleIdeasService, type TitleIdeasInput } from "../../application/titles/title-ideas.service";
import { errorMessage, ResearchOwner } from "./research-owner";

@Controller("api/titles")
export class TitlesController {
  constructor(
    private readonly owners: ResearchOwner,
    private readonly titles: TitleIdeasService,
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
}
