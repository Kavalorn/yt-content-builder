import { All, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import {
  addFeed,
  dropSource,
  hideStory,
  newsBoard,
  sweepNews,
  toggleSource,
  type StorySort,
} from "../../public-api";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

@Controller("api/news")
export class NewsController {
  /**
   * Стрічка «раніше за відео».
   *
   * Квоти YouTube не витрачає жодним боком: усі джерела тут — чужі відкриті
   * API та RSS. Головна колонка — не сама новина, а те, чи встиг хтось у ніші
   * зняти про неї відео.
   */
  @All()
  board(@Req() req: Request) {
    const params = qs(req);

    const number = (name: string): number | undefined => {
      const raw = params.get(name);
      if (raw === null) return undefined;
      const value = Number(raw);
      return Number.isFinite(value) ? value : undefined;
    };

    const status = params.get("status");
    const sort = params.get("sort");

    return newsBoard({
      days: number("days"),
      status:
        status === "open" || status === "starting" || status === "covered" || status === "all"
          ? status
          : undefined,
      sourceId: params.get("source") ?? undefined,
      sort: sort ? (sort as StorySort) : undefined,
      withHidden: params.get("hidden") === "1",
      limit: number("limit"),
    });
  }

  /** Обійти джерела просто зараз. Секунди, і жодної одиниці квоти. */
  @Post("sweep")
  @HttpCode(200)
  async sweep() {
    try {
      return await sweepNews("hand");
    } catch (error) {
      throw bad(message(error));
    }
  }

  /**
   * Джерела: додати стрічку або переглянути список.
   *
   * Приймається адреса RSS чи Atom — вона перевіряється одразу, бо адреса
   * блогу й адреса його стрічки це різні речі.
   */
  @Get("sources")
  sources() {
    return newsBoard({ limit: 0 }).sources;
  }

  @Post("sources")
  @HttpCode(200)
  async addSource(@Body() body: { url?: string }) {
    try {
      return await addFeed(body?.url ?? "");
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Patch("sources/:id")
  toggleSource(@Param("id") id: string, @Body() body: { enabled?: unknown }) {
    if (typeof body?.enabled !== "boolean") throw bad("потрібне поле enabled");
    toggleSource(decodeURIComponent(id), body.enabled);
    return { ok: true };
  }

  @Delete("sources/:id")
  dropSource(@Param("id") id: string) {
    dropSource(decodeURIComponent(id));
    return { ok: true };
  }

  /** Прибрати новину зі стрічки — або повернути. */
  @Patch("stories/:id")
  hideStory(@Param("id") id: string, @Body() body: { hidden?: unknown }) {
    if (typeof body?.hidden !== "boolean") throw bad("потрібне поле hidden");
    hideStory(decodeURIComponent(id), body.hidden);
    return { ok: true };
  }
}
