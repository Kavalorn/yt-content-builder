import { All, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import {
  addDefaultSources,
  addFeed,
  copyNews,
  dropSource,
  hideStory,
  isStorySort,
  newsBoard,
  setSummaryModel,
  summarizeStory,
  summaryModel,
  SummaryError,
  sweepNews,
  toggleSource,
} from "../../public-api";
import { channelOrActive } from "../../../publishing/public-api";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Чия стрічка: канал із запиту або обраний. Порожньо — каналів немає зовсім. */
const ownerOf = (raw: unknown): string =>
  channelOrActive(typeof raw === "string" && raw ? raw : null) ?? "";

@Controller("api/news")
export class NewsController {
  /**
   * Стрічка «раніше за відео» — каналу `owner`.
   *
   * Квоти YouTube не витрачає жодним боком: усі джерела тут — чужі відкриті
   * API та RSS. Головна колонка — не сама новина, а те, чи встиг хтось у ніші
   * цього каналу зняти про неї відео.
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
    const dir = params.get("dir");

    return newsBoard(ownerOf(params.get("owner")), {
      days: number("days"),
      status:
        status === "open" || status === "starting" || status === "covered" || status === "all"
          ? status
          : undefined,
      sourceId: params.get("source") ?? undefined,
      // Незнайомий порядок — типовий, а не падіння: вкладка, відкрита до
      // оновлення, може попросити те, чого вже немає.
      sort: isStorySort(sort) ? sort : undefined,
      dir: dir === "asc" || dir === "desc" ? dir : undefined,
      withHidden: params.get("hidden") === "1",
      limit: number("limit"),
      offset: number("offset"),
    });
  }

  /** Обійти джерела каналу просто зараз. Секунди, і жодної одиниці квоти. */
  @Post("sweep")
  @HttpCode(200)
  async sweep(@Body() body: { owner?: unknown } | undefined) {
    try {
      return await sweepNews(ownerOf(body?.owner), "hand");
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
  sources(@Req() req: Request) {
    return newsBoard(ownerOf(qs(req).get("owner")), { limit: 0 }).sources;
  }

  @Post("sources")
  @HttpCode(200)
  async addSource(@Body() body: { url?: string; owner?: unknown }) {
    try {
      return await addFeed(ownerOf(body?.owner), body?.url ?? "");
    } catch (error) {
      throw bad(message(error));
    }
  }

  /**
   * Джерела за замовчуванням — Hacker News, Techmeme, Lobsters і GitHub.
   *
   * Новий канал їх сам не отримує: це технічні стрічки, а ніша в нього може
   * бути будь-яка. Кнопкою — коли це справді його ніша.
   */
  @Post("defaults")
  @HttpCode(200)
  defaults(@Body() body: { owner?: unknown } | undefined) {
    return { added: addDefaultSources(ownerOf(body?.owner)) };
  }

  /** Узяти список джерел в іншого нашого каналу. */
  @Post("copy")
  @HttpCode(200)
  copy(@Body() body: { from?: unknown; owner?: unknown }) {
    const owner = ownerOf(body?.owner);
    const from = typeof body?.from === "string" ? body.from : "";
    if (!from || from === owner) throw bad("вкажіть інший канал, чий список узяти");
    return { added: copyNews(from, owner) };
  }

  @Patch("sources/:id")
  toggleSource(
    @Param("id") id: string,
    @Body() body: { enabled?: unknown; owner?: unknown },
  ) {
    if (typeof body?.enabled !== "boolean") throw bad("потрібне поле enabled");
    toggleSource(ownerOf(body.owner), decodeURIComponent(id), body.enabled);
    return { ok: true };
  }

  @Delete("sources/:id")
  dropSource(@Param("id") id: string, @Req() req: Request) {
    dropSource(ownerOf(qs(req).get("owner")), decodeURIComponent(id));
    return { ok: true };
  }

  /** Прибрати новину зі стрічки каналу — або повернути. */
  @Patch("stories/:id")
  hideStory(@Param("id") id: string, @Body() body: { hidden?: unknown; owner?: unknown }) {
    if (typeof body?.hidden !== "boolean") throw bad("потрібне поле hidden");
    hideStory(ownerOf(body.owner), decodeURIComponent(id), body.hidden);
    return { ok: true };
  }

  /**
   * Короткий зміст новини й оцінка під канал `owner`: готове — одразу, ні — скласти.
   *
   * Складання — це сторінка статті й виклик моделі, тобто секунди, а на
   * зайнятій безкоштовній моделі й хвилини. Відповідь приходить, коли все
   * готове; `force` — скласти заново, навіть якщо готове вже є.
   */
  @Post("stories/:id/summary")
  @HttpCode(200)
  async summarize(@Param("id") id: string, @Body() body: { force?: unknown; owner?: unknown } | undefined) {
    try {
      return await summarizeStory(decodeURIComponent(id), {
        owner: ownerOf(body?.owner),
        force: body?.force === true,
      });
    } catch (error) {
      throw bad(message(error), error instanceof SummaryError ? error.status : 500);
    }
  }

  /** Модель, якою складається короткий зміст, — одна на всі канали. */
  @Get("summary-model")
  summaryModel() {
    return summaryModel();
  }

  @Patch("summary-model")
  async setSummaryModel(@Body() body: { provider?: unknown; model?: unknown; confirmPaid?: unknown }) {
    try {
      return await setSummaryModel(body ?? {});
    } catch (error) {
      throw bad(message(error), error instanceof SummaryError ? error.status : 500);
    }
  }
}
