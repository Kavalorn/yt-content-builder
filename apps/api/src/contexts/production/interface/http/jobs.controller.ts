import { All, Body, Controller, Delete, Get, HttpCode, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { RemotionStudio } from "../../../media/public-api";
import { ChannelCatalog, PublishSyncService } from "../../../publishing/public-api";
import { JobCreationService, type NewJobInput } from "../../application/jobs/job-creation.service";
import { PurgeService } from "../../application/purge.service";
import { JobQueue } from "../../application/queue/job-queue.service";
import { JobViews } from "../../application/views/job-views.service";
import type { Job } from "../../domain/job";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { errorMessage, httpFailure } from "./http-failure";

/** Задачі: список, створення, картка, видалення. Рух конвеєра — у контролерах кроків. */
@Controller("api")
export class JobsController {
  constructor(
    private readonly jobs: JobRepository,
    private readonly views: JobViews,
    private readonly creation: JobCreationService,
    private readonly queue: JobQueue,
    private readonly purges: PurgeService,
    private readonly sync: PublishSyncService,
    private readonly channels: ChannelCatalog,
    private readonly apps: VideoAppDirectory,
    private readonly studio: RemotionStudio,
  ) {}

  /**
   * Спершу догоняємо канал: відкладені відео стають публічними без нас.
   * `?channel=` — відео одного каналу; задачі без каналу чи з прибраним
   * каналом ідуть за обраним.
   */
  @Get("jobs")
  async list(@Req() req: Request) {
    await this.sync.syncQuietly();
    const channel = qs(req).get("channel");
    const all = this.jobs.list();
    if (!channel) return all.map((job) => this.views.summary(job));

    const status = await this.channels.status();
    const known = new Set(status.channels.map((c) => c.id));
    const mine = (id: string | null) => id === channel || (channel === status.active && (!id || !known.has(id)));
    return all.filter((job) => mine(job.channel_id)).map((job) => this.views.summary(job));
  }

  @Post("jobs")
  @HttpCode(201)
  async create(@Body() body: NewJobInput) {
    try {
      return this.views.payload((await this.creation.create(body ?? {})).id);
    } catch (error) {
      throw httpFailure(error);
    }
  }

  @Get("jobs/:id")
  async job(@Param("id") id: string) {
    await this.sync.syncQuietly();
    const payload = this.views.payload(id);
    if (!payload) throw bad("немає такої задачі", 404);
    return payload;
  }

  /** Studio бачить лише той канал, з чиєї теки його підняли; інший канал — перепідіймається. */
  @Post("jobs/:id/studio")
  @HttpCode(200)
  async openStudio(@Param("id") id: string) {
    const job = this.known(id);
    try {
      return { running: true, url: await this.studio.start(this.apps.ofJob(job), job.slug ?? undefined) };
    } catch (error) {
      throw bad(errorMessage(error), 409);
    }
  }

  /** `?purge=1` прибирає й файли — але не з-під кроку, що саме в них пише. */
  @Delete("jobs/:id")
  async remove(@Param("id") id: string, @Req() req: Request) {
    const job = this.known(id);
    const purge = qs(req).get("purge") === "1";
    if (purge && this.queue.isRunning(id)) throw bad("задача працює — спершу зупиніть її", 409);

    this.queue.cancel(id);
    const result = purge ? await this.purges.purge(job) : null;
    this.jobs.delete(id);
    return { ok: true, purge: result };
  }

  /** Що саме зникне з диска — щоб «Ви впевнені?» було предметним. */
  @All("jobs/:id/purge")
  async purgePlan(@Param("id") id: string) {
    const job = this.known(id);
    return { ...(await this.purges.plan(job)), running: this.queue.isRunning(job.id) };
  }

  private known(id: string): Job {
    const job = this.jobs.get(id);
    if (!job) throw bad("немає такої задачі", 404);
    return job;
  }
}
