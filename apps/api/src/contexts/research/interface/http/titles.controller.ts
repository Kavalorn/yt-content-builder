import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { titleIdeas, TitleIdeasError, type TitleIdeasInput } from "../../public-api";
import { channelOrActive } from "../../../publishing/public-api";
import { bad } from "../../../../platform/http/errors";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

@Controller("api/titles")
export class TitlesController {
  /**
   * Десять назв для нового відео — з референсів, готового тексту чи самої назви.
   *
   * Тіло — те, що зараз у формі: назва, опис, рядки референсів, текст озвучки
   * (лише в ручному режимі), модель «Опису для YouTube» і канал, для якого
   * відео. Квоти YouTube не витрачає: чужі відео читаються через oEmbed.
   */
  @Post("ideas")
  @HttpCode(200)
  async ideas(@Body() body: Omit<TitleIdeasInput, "owner"> & { owner?: unknown }) {
    const raw = body?.owner;
    try {
      return await titleIdeas({
        ...(body ?? {}),
        owner: channelOrActive(typeof raw === "string" && raw ? raw : null) ?? "",
      });
    } catch (error) {
      throw bad(message(error), error instanceof TitleIdeasError ? error.status : 500);
    }
  }
}
