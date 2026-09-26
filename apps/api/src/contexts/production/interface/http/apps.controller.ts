import { Body, Controller, Get, HttpCode, Post, Put, Req } from "@nestjs/common";
import type { VideoAppsPayload } from "@ycb/contracts";
import type { Request } from "express";
import { APPS_DIR, appRel, videoAppAt, type VideoApp } from "../../../../platform/config";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { ChannelAdminService, ChannelCatalog } from "../../../publishing/public-api";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { VideoAppInstaller } from "../../infrastructure/video-apps/video-app.installer";
import { VideoAppScaffold } from "../../infrastructure/video-apps/video-app.scaffold";
import { errorMessage } from "./http-failure";

/** Відео-аппи: які є, заведення нової, залежності й конституція. */
@Controller("api/apps")
export class AppsController {
  constructor(
    private readonly apps: VideoAppDirectory,
    private readonly installer: VideoAppInstaller,
    private readonly scaffold: VideoAppScaffold,
    private readonly channels: ChannelCatalog,
    private readonly admin: ChannelAdminService,
  ) {}

  @Get()
  list() {
    return this.payload();
  }

  /** З `channel` — одразу віддати аппу каналу. Залежності ставляться у фоні. */
  @Post()
  @HttpCode(200)
  async create(@Body() body: { name?: unknown; channel?: unknown; skills?: unknown } | undefined) {
    const channelId = typeof body?.channel === "string" ? body.channel : null;
    const channel = channelId ? this.channels.find(channelId) : null;
    if (channelId && !channel) throw bad("такого каналу немає серед підключених", 404);

    let rel: string;
    try {
      const app = this.scaffold.create({
        name: typeof body?.name === "string" ? body.name : "",
        title: channel?.title ?? "",
        niche: channel?.settings.niche ?? "",
        skills: body?.skills !== false,
      });
      rel = app.rel;
      if (channel) this.admin.setApp(channel.id, rel);
      this.installer.install(app);
    } catch (error) {
      throw bad(errorMessage(error));
    }
    return { created: rel, ...(await this.payload()) };
  }

  /** Ще раз — після збою мережі чи руками видаленого node_modules. */
  @Post("install")
  @HttpCode(200)
  install(@Body() body: { path?: unknown } | undefined) {
    this.installer.install(this.app(body?.path));
    return this.payload();
  }

  @Get("constitution")
  constitution(@Req() req: Request) {
    const app = this.app(qs(req).get("path"));
    return { path: app.rel, text: this.apps.readConstitution(app) };
  }

  @Put("constitution")
  saveConstitution(@Body() body: { path?: unknown; text?: unknown } | undefined) {
    if (typeof body?.text !== "string") throw bad("потрібен текст конституції");
    const app = this.app(body?.path);
    try {
      this.apps.writeConstitution(app, body.text);
    } catch (error) {
      throw bad(errorMessage(error));
    }
    return { path: app.rel, text: this.apps.readConstitution(app) };
  }

  private app(raw: unknown): VideoApp {
    const target = typeof raw === "string" ? raw : "";
    const problem = target ? this.apps.problem(target) : "потрібен шлях до аппи";
    if (problem) throw bad(problem);
    return videoAppAt(target);
  }

  private async payload(): Promise<VideoAppsPayload> {
    const status = await this.channels.status();
    const bindings = status.channels.map((c) => ({ id: c.id, title: c.title, app: c.app }));
    return { apps: this.apps.list(bindings), dir: appRel(APPS_DIR) };
  }
}
