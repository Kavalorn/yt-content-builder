import { Body, Controller, Delete, Get, HttpCode, Post, Put } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { TelegramLinkService, TelegramSetupError } from "../../application/telegram-link.service";
import { TelegramDelivery } from "../../application/telegram-delivery.service";

const failure = (error: unknown) =>
  bad(error instanceof Error ? error.message : String(error), error instanceof TelegramSetupError ? 400 : 502);

/** Бот у Telegram: токен, прив'язка чату, перевірка зв'язку. */
@Controller("api/telegram")
export class TelegramController {
  constructor(
    private readonly link: TelegramLinkService,
    private readonly delivery: TelegramDelivery,
  ) {}

  @Get()
  state() {
    return this.link.state();
  }

  /** Токен від @BotFather — перевіряється в Telegram до запису. */
  @Put("token")
  async setToken(@Body() body: { token?: unknown } | undefined) {
    try {
      return await this.link.setToken(body?.token);
    } catch (error) {
      throw failure(error);
    }
  }

  @Delete("token")
  removeToken() {
    return this.link.removeToken();
  }

  /** Одноразове посилання `t.me/<бот>?start=<код>` — пів години. */
  @Post("link")
  @HttpCode(200)
  startLink() {
    try {
      return this.link.startLink();
    } catch (error) {
      throw failure(error);
    }
  }

  @Delete("chat")
  unlink() {
    return this.link.unlink();
  }

  @Post("test")
  @HttpCode(200)
  async test() {
    try {
      await this.link.test();
      return { ok: true };
    } catch (error) {
      throw failure(error);
    }
  }

  /** Доставити невідправлене просто зараз, не чекаючи хвилини. */
  @Post("deliver")
  @HttpCode(200)
  async deliver() {
    return { sent: await this.delivery.tick() };
  }
}
