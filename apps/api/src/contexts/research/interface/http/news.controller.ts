import { All, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { HnTrailsService } from "../../application/news/hn/hn-trails.service";
import { NewsBoardService } from "../../application/news/news-board.service";
import { NewsSourcesService } from "../../application/news/news-sources.service";
import { NewsSweepService } from "../../application/news/news-sweep.service";
import { StorySummaryService } from "../../application/news/summary/story-summary.service";
import { SummaryModelService } from "../../application/news/summary/summary-model.service";
import { ResearchError } from "../../application/research.error";
import { StoryScoring } from "../../domain/news/score";
import { errorMessage, ResearchOwner } from "./research-owner";

const failure = (error: unknown) => bad(errorMessage(error), error instanceof ResearchError ? error.status : 500);

@Controller("api/news")
export class NewsController {
  constructor(
    private readonly owners: ResearchOwner,
    private readonly boards: NewsBoardService,
    private readonly sources: NewsSourcesService,
    private readonly sweeps: NewsSweepService,
    private readonly summaries: StorySummaryService,
    private readonly summaryModel: SummaryModelService,
    private readonly trails: HnTrailsService,
  ) {}

  @All()
  board(@Req() req: Request) {
    const params = qs(req);
    const number = (name: string): number | undefined => {
      const raw = params.get(name);
      if (raw === null) return undefined;
      const value = Number(raw);
      return Number.isFinite(value) ? value : undefined;
    };
    const sort = params.get("sort");
    const dir = params.get("dir");
    return this.boards.board(this.owners.of(params.get("owner")), {
      days: number("days"),
      sourceId: params.get("source") ?? undefined,
      q: params.get("q") ?? undefined,
      sort: StoryScoring.isStorySort(sort) ? sort : undefined,
      dir: dir === "asc" || dir === "desc" ? dir : undefined,
      fit: params.get("fit") === "none" ? "none" : number("fit"),
      withHidden: params.get("hidden") === "1",
      onlyNew: params.get("new") === "1",
      limit: number("limit"),
      offset: number("offset"),
    });
  }

  @Post("sweep")
  @HttpCode(200)
  async sweep(@Body() body: { owner?: unknown } | undefined) {
    try {
      return await this.sweeps.sweep(this.owners.of(body?.owner), "hand");
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }

  @Get("sources")
  listSources(@Req() req: Request) {
    return this.boards.board(this.owners.of(qs(req).get("owner")), { limit: 0 }).sources;
  }

  @Post("sources")
  @HttpCode(200)
  async addSource(@Body() body: { url?: string; owner?: unknown }) {
    try {
      return await this.sources.addFeed(this.owners.of(body?.owner), body?.url ?? "");
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }

  /** Hacker News, Techmeme, Lobsters і GitHub — кнопкою, коли це справді ніша каналу. */
  @Post("defaults")
  @HttpCode(200)
  defaults(@Body() body: { owner?: unknown } | undefined) {
    return { added: this.sources.addDefaults(this.owners.of(body?.owner)) };
  }

  @Post("copy")
  @HttpCode(200)
  copy(@Body() body: { from?: unknown; owner?: unknown }) {
    const owner = this.owners.of(body?.owner);
    const from = typeof body?.from === "string" ? body.from : "";
    if (!from || from === owner) throw bad("вкажіть інший канал, чий список узяти");
    return { added: this.sources.copy(from, owner) };
  }

  /** `enabled` — читати чи пропускати; `notify` — дзвіночок, нове в підписки. */
  @Patch("sources/:id")
  toggleSource(@Param("id") id: string, @Body() body: { enabled?: unknown; notify?: unknown; owner?: unknown }) {
    const hasEnabled = typeof body?.enabled === "boolean";
    const hasNotify = typeof body?.notify === "boolean";
    if (!hasEnabled && !hasNotify) throw bad("потрібне поле enabled або notify");
    const owner = this.owners.of(body.owner);
    const source = decodeURIComponent(id);
    if (hasEnabled) this.sources.toggle(owner, source, body.enabled as boolean);
    if (hasNotify) this.sources.setNotify(owner, source, body.notify as boolean);
    return { ok: true };
  }

  @Delete("sources/:id")
  dropSource(@Param("id") id: string, @Req() req: Request) {
    this.sources.drop(this.owners.of(qs(req).get("owner")), decodeURIComponent(id));
    return { ok: true };
  }

  @Patch("stories/:id")
  hideStory(@Param("id") id: string, @Body() body: { hidden?: unknown; owner?: unknown }) {
    if (typeof body?.hidden !== "boolean") throw bad("потрібне поле hidden");
    this.sources.hideStory(this.owners.of(body.owner), decodeURIComponent(id), body.hidden);
    return { ok: true };
  }

  /** Хід однієї історії для великого графіка — густіше, ніж у стрічці. */
  @Get("stories/:id/trail")
  trail(@Param("id") id: string) {
    return this.trails.detail(decodeURIComponent(id));
  }

  /** Відповідь — коли все готове; `force` — скласти заново, навіть якщо готове вже є. */
  @Post("stories/:id/summary")
  @HttpCode(200)
  async summarize(@Param("id") id: string, @Body() body: { force?: unknown; owner?: unknown } | undefined) {
    try {
      return await this.summaries.summarize(decodeURIComponent(id), {
        owner: this.owners.of(body?.owner),
        force: body?.force === true,
      });
    } catch (error) {
      throw failure(error);
    }
  }

  @Get("summary-model")
  currentSummaryModel() {
    return this.summaryModel.current();
  }

  @Patch("summary-model")
  async setSummaryModel(@Body() body: { provider?: unknown; model?: unknown; confirmPaid?: unknown }) {
    try {
      return await this.summaryModel.choose(body ?? {});
    } catch (error) {
      throw failure(error);
    }
  }
}
