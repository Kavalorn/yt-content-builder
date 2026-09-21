import { All, Controller, Delete, Get, HttpCode, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import {
  authUrl,
  completeAuth,
  disconnect as disconnectYouTube,
  quotaState,
  refreshChannel,
  youtubeStatus,
} from "../../public-api";
import { bad } from "../../../../platform/http/errors";
import { authPage } from "./auth-page";
import { qs } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

@Controller("api/youtube")
export class YouTubeController {
  /**
   * Канал: стан підключення, згода й від'єднання.
   *
   * Ендпоінт стану навмисно не ходить у мережу — він малює екран і має
   * відповідати навіть без інтернету.
   */
  @Get()
  async status() {
    return youtubeStatus();
  }

  @Post()
  @HttpCode(200)
  async refresh() {
    try {
      const channel = await refreshChannel();
      return { ...(await youtubeStatus()), channel };
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete()
  async disconnect() {
    disconnectYouTube();
    return youtubeStatus();
  }

  /**
   * Скільки квоти Data API лишилось на сьогодні.
   *
   * Мережі тут немає — число рахується з власної книги витрат, іншого джерела
   * Google не дає.
   */
  @All("quota")
  quota() {
    return quotaState();
  }

  /** Посилання на згоду Google. Відкривається у вкладці, а не редиректом. */
  @Post("auth")
  @HttpCode(200)
  async auth() {
    try {
      return { url: await authUrl() };
    } catch (error) {
      throw bad(message(error));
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

    if (error) return page(`Google відмовив: ${error}`, false);
    if (!code) return page("Google не передав коду згоди", false);

    try {
      const channel = await completeAuth(code, params.get("state"));
      return page(channel ? `Канал «${channel.title}» підключено` : "Канал підключено", true);
    } catch (err) {
      return page(message(err), false);
    }
  }
}
