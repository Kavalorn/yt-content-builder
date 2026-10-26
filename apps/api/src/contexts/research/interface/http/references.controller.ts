import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { ResearchError } from "../../application/research.error";
import { RefSearchService, type RefSearchInput } from "../../application/titles/ref-search.service";
import { errorMessage, ResearchOwner } from "./research-owner";

@Controller("api/references")
export class ReferencesController {
  constructor(
    private readonly owners: ResearchOwner,
    private readonly search: RefSearchService,
  ) {}

  /** Тіло — те, що зараз у формі. Відповідь — за кілька хвилин: модель відкриває кожну сторінку. */
  @Post("find")
  @HttpCode(200)
  async find(@Body() body: Omit<RefSearchInput, "owner"> & { owner?: unknown }) {
    try {
      return await this.search.find({ ...(body ?? {}), owner: this.owners.of(body?.owner) });
    } catch (error) {
      throw bad(errorMessage(error), error instanceof ResearchError ? error.status : 500);
    }
  }
}
