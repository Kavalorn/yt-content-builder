import { All, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { config } from "../../../../platform/config";
import {
  board,
  discover,
  follow,
  hide,
  ideasEnabled,
  niche,
  suggest,
  suggestIdeas,
  sweep,
  toggle,
  unfollow,
  type BoardFilters,
  type SortKey,
} from "../../public-api";
import { youtubeStatus } from "../../../publishing/public-api";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

@Controller("api/trends")
export class TrendsController {
  /**
   * Дошка трендів: усе, що показує сторінка, одним запитом.
   *
   * Мережі тут немає — це підрахунок над тим, що вже зібрано обходом. Тому
   * фільтри й сортування живуть у параметрах, а не в клієнті.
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

    const shorts = params.get("shorts");
    const sort = params.get("sort");

    const filters: BoardFilters = {
      days: number("days"),
      shorts: shorts === "all" || shorts === "only" || shorts === "none" ? shorts : undefined,
      sort: sort ? (sort as SortKey) : undefined,
      channelId: params.get("channel") ?? undefined,
      minOutlier: number("minOutlier"),
      withHidden: params.get("hidden") === "1",
      limit: number("limit"),
      offset: number("offset"),
    };

    return board(filters);
  }

  /**
   * Обійти список каналів просто зараз.
   *
   * Відповідь приходить після обходу, а не одразу: сорок каналів — це секунд
   * тридцять, і показувати весь цей час порожню дошку немає сенсу.
   */
  @Post("sweep")
  @HttpCode(200)
  async sweep() {
    try {
      return await sweep("hand");
    } catch (error) {
      throw bad(message(error));
    }
  }

  /**
   * Знайти канали ніші словами.
   *
   * Основний шлях читає ту саму сторінку видачі, яку відкрила б людина, і не
   * коштує квоти. Запасний, `search.list`, коштує сто одиниць, тож іде лише з
   * окремої згоди: `paid: true`.
   */
  @Post("discover")
  @HttpCode(200)
  async discover(@Body() body: { query?: string; paid?: unknown }) {
    try {
      return await discover(body?.query ?? "", { paid: body?.paid === true });
    } catch (error) {
      throw bad(message(error));
    }
  }

  /** Канали ніші: додати або переглянути. */
  @Get("channels")
  channels() {
    return board({ limit: 0 }).channels;
  }

  @Post("channels")
  @HttpCode(200)
  async follow(@Body() body: { query?: string }) {
    try {
      return await follow(body?.query ?? "");
    } catch (error) {
      throw bad(message(error));
    }
  }

  /** Вимкнений канал лишається в списку зі своєю історією, але в обхід не йде. */
  @Patch("channels/:id")
  toggleChannel(@Param("id") id: string, @Body() body: { enabled?: unknown }) {
    if (typeof body?.enabled !== "boolean") throw bad("потрібне поле enabled");
    toggle(id, body.enabled);
    return { ok: true };
  }

  @Delete("channels/:id")
  unfollow(@Param("id") id: string) {
    unfollow(id);
    return { ok: true };
  }

  /** Прибрати ідею з дошки — або повернути назад. */
  @Patch("videos/:id")
  hideVideo(@Param("id") id: string, @Body() body: { hidden?: unknown }) {
    if (typeof body?.hidden !== "boolean") throw bad("потрібне поле hidden");
    hide(id, body.hidden);
    return { ok: true };
  }

  /**
   * Як це формулюють люди — підказки з рядка пошуку YouTube.
   *
   * Квоти не коштує нічого: це не Data API. Через сервер, а не з браузера, бо
   * той ендпоінт не віддає заголовків для чужого походження.
   */
  @All("suggest")
  async suggest(@Req() req: Request) {
    const params = qs(req);
    const query = params.get("q") ?? "";
    if (!query.trim()) return [];
    return suggest(query, params.get("lang") ?? config.youtube.language ?? "uk");
  }

  /**
   * Необов'язковий крок: назвати теми словами.
   *
   * Вимкнений у конфігу — відмовляємо одразу, не витрачаючи виклик.
   */
  @Post("ideas")
  @HttpCode(200)
  async ideas(@Body() body: { count?: number; days?: number }) {
    if (!ideasEnabled()) throw bad("крок із моделлю вимкнено в config.json", 409);

    const current = board({ days: body?.days, limit: 60 });
    if (current.videos.length === 0) throw bad("на дошці порожньо — спершу обхід");

    const status = await youtubeStatus();

    try {
      return await suggestIdeas({
        niche: niche(status.channel?.title ?? "YouTube"),
        videos: current.videos,
        phrases: current.phrases,
        count: body?.count,
      });
    } catch (error) {
      throw bad(message(error));
    }
  }
}
