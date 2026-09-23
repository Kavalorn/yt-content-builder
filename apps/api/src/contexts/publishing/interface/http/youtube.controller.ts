import { All, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import {
  addClient,
  connectChannel,
  consentUrl,
  disconnectChannel,
  forgetChannel,
  quotaOfChannel,
  refreshChannel,
  setChannelApp,
  setChannelContact,
  setChannelSettings,
  switchChannel,
  youtubeStatus,
  YouTubeError,
} from "../../public-api";
import { bad } from "../../../../platform/http/errors";
import { authPage } from "./auth-page";
import { qs } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Відмова словами — і з нашим кодом, якщо він є: «немає такого каналу» — це 404,
 * «спершу від'єднайте» — 409. Коди Google сюди не проходять: 401 від його
 * сервера — не те саме, що 401 від нашого.
 */
function refuse(error: unknown): never {
  const ours = error instanceof YouTubeError && (error.status === 404 || error.status === 409);
  throw bad(message(error), ours ? error.status : 400);
}

@Controller("api/youtube")
export class YouTubeController {
  /**
   * Канали: які підключені, котрий обраний, чи є чим підключати.
   *
   * Ендпоінт стану навмисно не ходить у мережу — він малює екран і має
   * відповідати навіть без інтернету.
   */
  @Get()
  async status() {
    return youtubeStatus();
  }

  /**
   * Скільки квоти Data API лишилось на сьогодні.
   *
   * Мережі тут немає — число рахується з власної книги витрат, іншого джерела
   * Google не дає. Квота належить проєкту Google Cloud, а не каналу: `channel`
   * каже, чий проєкт показати. Без нього — проєкт обраного каналу.
   */
  @All("quota")
  async quota(@Req() req: Request) {
    const channel = qs(req).get("channel") || (await youtubeStatus()).active;
    return quotaOfChannel(channel);
  }

  /**
   * Посилання на згоду Google. Відкривається у вкладці, а не редиректом.
   *
   * `channel` — перепідключити відомий канал: Google одразу запропонує його
   * акаунт. Без нього — додати новий.
   *
   * `client` — через який проєкт Google Cloud: не передано — через той, яким
   * канал уже підключено; `null` — через спільний; id — через власний.
   */
  @Post("auth")
  @HttpCode(200)
  async auth(@Body() body: { channel?: string | null; client?: string | null } | undefined) {
    try {
      return { url: await consentUrl(body?.channel ?? null, body?.client) };
    } catch (error) {
      refuse(error);
    }
  }

  /**
   * Власний проєкт Google Cloud для каналу — щоб у нього була своя квота.
   *
   * Приходить файл client_secret, як його віддає консоль, текстом. Назад —
   * посилання на згоду вже через цей проєкт: без згоди клієнт нічого не
   * змінює. Секрет назад не повертається ніколи.
   */
  @Post("clients")
  @HttpCode(200)
  async client(@Body() body: { json?: unknown; channel?: string | null } | undefined) {
    try {
      return await addClient(body?.json, body?.channel ?? null);
    } catch (error) {
      refuse(error);
    }
  }

  /**
   * Сюди Google повертає людину після згоди.
   *
   * Відповідь — сторінка, а не JSON: її читає браузер, а не наш клієнт.
   * Адреса зареєстрована на порт інтерфейсу, тож запит приходить через нього.
   */
  @All("callback")
  async callback(@Req() req: Request, @Res() res: Response) {
    const params = qs(req);
    const error = params.get("error");
    const code = params.get("code");

    const page = (body: string, ok: boolean) =>
      res
        .status(ok ? 200 : 400)
        .type("text/html; charset=utf-8")
        .send(authPage(body, ok));

    /*
     * `access_denied` приходить не лише тоді, коли людина натиснула «Скасувати».
     * Застосунок у режимі Testing пускає лише записаних тестувальників, і
     * новий акаунт — а з другим каналом він майже завжди новий — Google
     * відвертає тим самим словом. Без підказки це виглядало б як «не вийшло»
     * без жодної причини.
     */
    if (error === "access_denied") {
      return page(
        "Google не пустив цей акаунт. Якщо застосунок у Google Cloud у режимі Testing — додайте пошту акаунта в Test users (OAuth consent screen → Audience) і спробуйте ще раз.",
        false,
      );
    }
    if (error) return page(`Google відмовив: ${error}`, false);
    if (!code) return page("Google не передав коду згоди", false);

    try {
      const done = await connectChannel(code, params.get("state"));
      const who = done.channel.email ? ` через ${done.channel.email}` : "";
      const head = done.added
        ? `Канал «${done.channel.title}» додано${who}`
        : `Канал «${done.channel.title}» підключено знову${who}`;
      const note = done.instead
        ? `. Перепідключали «${done.instead}», але в Google обрали інший акаунт — «${done.instead}» досі без нової згоди.`
        : "";
      return page(head + note, !done.instead);
    } catch (err) {
      return page(message(err), false);
    }
  }

  /**
   * Правка каналу: зробити обраним, задати пошту для опису, свої налаштування
   * чи відео-аппу.
   *
   * Одним маршрутом, бо все це — властивості каналу, а не дії над YouTube:
   * жодна з них не ходить у мережу й не витрачає квоти. Перевіряється все до
   * запису: невірне значення спиняє латку цілком, а не її половину.
   */
  @Patch("channels/:id")
  async patch(
    @Param("id") id: string,
    @Body()
    body:
      | {
          active?: boolean;
          contactEmail?: string | null;
          settings?: unknown;
          app?: string | null;
        }
      | undefined,
  ) {
    try {
      if (body?.settings !== undefined) setChannelSettings(id, body.settings);
      if (body?.app !== undefined) setChannelApp(id, body.app);
      if (body?.contactEmail !== undefined) setChannelContact(id, body.contactEmail);
      if (body?.active === true) switchChannel(id);
    } catch (error) {
      refuse(error);
    }
    return youtubeStatus();
  }

  /** Перепитати Google, як зараз зветься канал і який у нього аватар. Коштує одиницю квоти. */
  @Post("channels/:id/refresh")
  @HttpCode(200)
  async refresh(@Param("id") id: string) {
    try {
      await refreshChannel(id);
    } catch (error) {
      refuse(error);
    }
    return youtubeStatus();
  }

  /**
   * Від'єднати канал, а з `?forget=1` — прибрати зі списку.
   *
   * Прибрати можна лише вже від'єднаний: два кроки, бо прибраний канал
   * забирає з перемикача свої відео, і робитись це має свідомо.
   */
  @Delete("channels/:id")
  async remove(@Param("id") id: string, @Req() req: Request) {
    try {
      if (qs(req).get("forget") === "1") forgetChannel(id);
      else disconnectChannel(id);
    } catch (error) {
      refuse(error);
    }
    return youtubeStatus();
  }
}
