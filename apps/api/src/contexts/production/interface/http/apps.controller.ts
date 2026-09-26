import { Body, Controller, Get, HttpCode, Post, Put, Req } from "@nestjs/common";
import type { Request } from "express";
import type { VideoAppsPayload } from "@ycb/contracts";
import { APPS_DIR, appRel, videoAppAt } from "../../../../platform/config";
import {
  appProblem,
  createApp,
  installApp,
  listApps,
  readConstitution,
  writeConstitution,
} from "../../application/video-apps";
import { PublishingBridge } from "../../../publishing/public-api";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { message } from "./shared";

/**
 * Відео-аппи: які є, заведення нової, залежності й конституція.
 *
 * Аппа — окремий Remotion-проєкт із власним стилем. Канал обирає свою в
 * налаштуваннях; тут — усе про самі аппи, незалежно від того, хто з каналів
 * у них робить відео.
 */
@Controller("api/apps")
export class AppsController {
  private async payload(): Promise<VideoAppsPayload> {
    const status = await PublishingBridge.channels.status();
    const bindings = status.channels.map((c) => ({ id: c.id, title: c.title, app: c.app }));
    return { apps: listApps(bindings), dir: appRel(APPS_DIR) };
  }

  @Get()
  async list() {
    return this.payload();
  }

  /**
   * Завести порожню аппу — і, з `channel`, одразу віддати її каналу.
   *
   * Залежності ставляться у фоні: це хвилини й сотні мегабайтів, і чекати
   * їх у відповіді означало б тримати вкладку на обриві з'єднання.
   */
  @Post()
  @HttpCode(200)
  async create(
    @Body() body: { name?: unknown; channel?: unknown; skills?: unknown } | undefined,
  ) {
    const channelId = typeof body?.channel === "string" ? body.channel : null;
    const channel = channelId ? PublishingBridge.channels.find(channelId) : null;
    if (channelId && !channel) throw bad("такого каналу немає серед підключених", 404);

    let rel: string;
    try {
      const app = createApp({
        name: typeof body?.name === "string" ? body.name : "",
        title: channel?.title ?? "",
        niche: channel?.settings.niche ?? "",
        skills: body?.skills !== false,
      });
      rel = app.rel;
      if (channel) PublishingBridge.admin.setApp(channel.id, rel);
      installApp(app);
    } catch (error) {
      throw bad(message(error));
    }

    return { created: rel, ...(await this.payload()) };
  }

  /** Поставити залежності ще раз — після збою мережі чи руками видаленого node_modules. */
  @Post("install")
  @HttpCode(200)
  async install(@Body() body: { path?: unknown } | undefined) {
    const target = typeof body?.path === "string" ? body.path : "";
    const problem = target ? appProblem(target) : "потрібен шлях до аппи";
    if (problem) throw bad(problem);
    installApp(videoAppAt(target));
    return this.payload();
  }

  /** Конституція аппи — `CLAUDE.md`, щоб правити палітру й нішу, не відкриваючи редактор. */
  @Get("constitution")
  constitution(@Req() req: Request) {
    const target = qs(req).get("path") ?? "";
    const problem = target ? appProblem(target) : "потрібен шлях до аппи";
    if (problem) throw bad(problem);
    const app = videoAppAt(target);
    return { path: app.rel, text: readConstitution(app) };
  }

  @Put("constitution")
  saveConstitution(@Body() body: { path?: unknown; text?: unknown } | undefined) {
    const target = typeof body?.path === "string" ? body.path : "";
    if (typeof body?.text !== "string") throw bad("потрібен текст конституції");
    const problem = target ? appProblem(target) : "потрібен шлях до аппи";
    if (problem) throw bad(problem);
    const app = videoAppAt(target);
    try {
      writeConstitution(app, body.text);
    } catch (error) {
      throw bad(message(error));
    }
    return { path: app.rel, text: readConstitution(app) };
  }
}
