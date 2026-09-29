import { Body, Controller, Get, HttpCode, Post, Put, Req } from "@nestjs/common";
import type { VideoAppsPayload } from "@ycb/contracts";
import type { Request } from "express";
import { videoAppAt, type VideoApp } from "../../../../platform/config";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { ChannelCatalog } from "../../../publishing/public-api";
import { ChannelApps } from "../../application/channel-apps.service";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { VideoAppInstaller } from "../../infrastructure/video-apps/video-app.installer";
import { errorMessage } from "./http-failure";

/** Теки каналів у відео-аппі: які є, заведення теки каналу, спільні залежності й конституція. */
@Controller("api/apps")
export class AppsController {
  constructor(
    private readonly apps: VideoAppDirectory,
    private readonly installer: VideoAppInstaller,
    private readonly channelApps: ChannelApps,
    private readonly channels: ChannelCatalog,
  ) {}

  @Get()
  list() {
    return this.payload();
  }

  /**
   * Теку канал дістає, щойно його підключили; сюди — коли тоді не вийшло або
   * канал підключено ще до того, як теки стали заводитись самі.
   */
  @Post()
  @HttpCode(200)
  create(@Body() body: { channel?: unknown } | undefined) {
    const channelId = typeof body?.channel === "string" ? body.channel : "";
    if (!this.channels.find(channelId)) throw bad("такого каналу немає серед підключених", 404);
    let created: string;
    try {
      created = this.channelApps.ensure(channelId);
    } catch (error) {
      throw bad(errorMessage(error));
    }
    return { created, ...this.payload() };
  }

  /** Ще раз — після збою мережі чи руками видаленого node_modules. */
  @Post("install")
  @HttpCode(200)
  install() {
    this.installer.install();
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
    const problem = target ? this.apps.problem(target) : "потрібен шлях до теки каналу";
    if (problem) throw bad(problem);
    return videoAppAt(target);
  }

  private payload(): VideoAppsPayload {
    return this.apps.list(this.channelApps.bindings());
  }
}
