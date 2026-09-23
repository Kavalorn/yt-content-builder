import { All, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { REPO_ROOT, videoAppAt } from "../../../../platform/config";
import {
  board,
  copyTrends,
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
import { channelOrActive, channelSetup } from "../../../publishing/public-api";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Чия це розвідка: канал із запиту або обраний.
 *
 * Порожній рядок — каналів немає зовсім: тоді це список, складений ще до
 * першого підключення, і його забере перший канал.
 */
const ownerOf = (raw: unknown): string =>
  channelOrActive(typeof raw === "string" && raw ? raw : null) ?? "";

@Controller("api/trends")
export class TrendsController {
  /**
   * Дошка трендів каналу: усе, що показує сторінка, одним запитом.
   *
   * Мережі тут немає — це підрахунок над тим, що вже зібрано обходом. Тому
   * фільтри й сортування живуть у параметрах, а не в клієнті. `owner` — наш
   * канал, чию дошку показати; `channel` — фільтр за чужим каналом зі списку.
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

    return board(ownerOf(params.get("owner")), filters);
  }

  /**
   * Обійти список каналу просто зараз.
   *
   * Відповідь приходить після обходу, а не одразу: сорок каналів — це секунд
   * тридцять, і показувати весь цей час порожню дошку немає сенсу.
   */
  @Post("sweep")
  @HttpCode(200)
  async sweep(@Body() body: { owner?: unknown } | undefined) {
    try {
      return await sweep(ownerOf(body?.owner), "hand");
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
  async discover(@Body() body: { query?: string; paid?: unknown; owner?: unknown }) {
    try {
      return await discover(ownerOf(body?.owner), body?.query ?? "", { paid: body?.paid === true });
    } catch (error) {
      throw bad(message(error));
    }
  }

  /** Канали ніші: додати або переглянути. */
  @Get("channels")
  channels(@Req() req: Request) {
    return board(ownerOf(qs(req).get("owner")), { limit: 0 }).channels;
  }

  @Post("channels")
  @HttpCode(200)
  async follow(@Body() body: { query?: string; owner?: unknown }) {
    try {
      return await follow(ownerOf(body?.owner), body?.query ?? "");
    } catch (error) {
      throw bad(message(error));
    }
  }

  /**
   * Узяти список конкурентів в іншого нашого каналу.
   *
   * Для каналу-сусіда в тій самій ніші — година пошуку, яку не треба
   * повторювати. Береться лише список: приховане в кожного своє.
   */
  @Post("copy")
  @HttpCode(200)
  copy(@Body() body: { from?: unknown; owner?: unknown }) {
    const owner = ownerOf(body?.owner);
    const from = typeof body?.from === "string" ? body.from : "";
    if (!from || from === owner) throw bad("вкажіть інший канал, чий список узяти");
    return { added: copyTrends(from, owner) };
  }

  /** Вимкнений канал лишається в списку зі своєю історією, але в обхід не йде. */
  @Patch("channels/:id")
  toggleChannel(
    @Param("id") id: string,
    @Body() body: { enabled?: unknown; owner?: unknown },
  ) {
    if (typeof body?.enabled !== "boolean") throw bad("потрібне поле enabled");
    toggle(ownerOf(body.owner), id, body.enabled);
    return { ok: true };
  }

  @Delete("channels/:id")
  unfollow(@Param("id") id: string, @Req() req: Request) {
    unfollow(ownerOf(qs(req).get("owner")), id);
    return { ok: true };
  }

  /** Прибрати ідею з дошки каналу — або повернути назад. */
  @Patch("videos/:id")
  hideVideo(@Param("id") id: string, @Body() body: { hidden?: unknown; owner?: unknown }) {
    if (typeof body?.hidden !== "boolean") throw bad("потрібне поле hidden");
    hide(ownerOf(body.owner), id, body.hidden);
    return { ok: true };
  }

  /**
   * Як це формулюють люди — підказки з рядка пошуку YouTube.
   *
   * Квоти не коштує нічого: це не Data API. Через сервер, а не з браузера, бо
   * той ендпоінт не віддає заголовків для чужого походження. Мова — каналу:
   * люди шукають словами тієї мови, якою він говорить.
   */
  @All("suggest")
  async suggest(@Req() req: Request) {
    const params = qs(req);
    const query = params.get("q") ?? "";
    if (!query.trim()) return [];
    const owner = ownerOf(params.get("owner"));
    return suggest(query, params.get("lang") ?? channelSetup(owner || null).settings.language ?? "uk");
  }

  /**
   * Необов'язковий крок: назвати теми словами.
   *
   * Вимкнений у конфігу — відмовляємо одразу, не витрачаючи виклик.
   */
  @Post("ideas")
  @HttpCode(200)
  async ideas(@Body() body: { count?: number; days?: number; owner?: unknown }) {
    if (!ideasEnabled()) throw bad("крок із моделлю вимкнено в config.json", 409);

    const owner = ownerOf(body?.owner);
    const current = board(owner, { days: body?.days, limit: 60 });
    if (current.videos.length === 0) throw bad("на дошці порожньо — спершу обхід");

    // З теки аппи каналу: Claude Code читає її конституцію, і ідеї мають бути
    // під нішу цього каналу. Аппи в каналу ще немає — з кореня репозиторію,
    // де чужої конституції немає: краще жодної, ніж сусідня.
    const setup = channelSetup(owner || null);
    const cwd = setup.app ? videoAppAt(setup.app).root : REPO_ROOT;

    try {
      return await suggestIdeas({
        niche: niche(owner),
        videos: current.videos,
        phrases: current.phrases,
        count: body?.count,
        cwd,
      });
    } catch (error) {
      throw bad(message(error));
    }
  }
}
