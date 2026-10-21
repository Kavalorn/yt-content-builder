import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { PeopleAccountsService, STARTER_PEOPLE } from "../../application/people/people-accounts.service";
import { PeopleBoardService } from "../../application/people/people-board.service";
import { PeopleSummaryService } from "../../application/people/people-summary.service";
import { PeopleSweepService } from "../../application/people/people-sweep.service";
import { PeopleTranslateService } from "../../application/people/people-translate.service";
import { ResearchError } from "../../application/research.error";
import { PostScoring } from "../../domain/people/score";
import { errorMessage, ResearchOwner } from "./research-owner";

const failure = (error: unknown) => bad(errorMessage(error), error instanceof ResearchError ? error.status : 500);

/** Люди, за якими стежить канал, і що вони пишуть. */
@Controller("api/people")
export class PeopleController {
  constructor(
    private readonly owners: ResearchOwner,
    private readonly boards: PeopleBoardService,
    private readonly accounts: PeopleAccountsService,
    private readonly sweeps: PeopleSweepService,
    private readonly translations: PeopleTranslateService,
    private readonly summaries: PeopleSummaryService,
  ) {}

  @Get()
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
      accountId: params.get("account") ?? undefined,
      q: params.get("q") ?? undefined,
      sort: PostScoring.isSort(sort) ? sort : undefined,
      dir: dir === "asc" || dir === "desc" ? dir : undefined,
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

  /** Таймер обходу каналу: `minutes` — одне з дозволених, 0 — лише кнопкою. */
  @Patch("sweep")
  setSweep(@Body() body: { minutes?: unknown; owner?: unknown } | undefined) {
    const owner = this.owners.of(body?.owner);
    try {
      return { every: this.sweeps.setEvery(owner, body?.minutes), nextAt: this.sweeps.nextAt(owner) };
    } catch (error) {
      throw bad(errorMessage(error));
    }
  }

  /** Профіль читається одразу — відповідь, коли він прочитаний. */
  @Post("accounts")
  @HttpCode(200)
  async add(@Body() body: { handle?: unknown; owner?: unknown } | undefined) {
    try {
      const handle = typeof body?.handle === "string" ? body.handle : "";
      return { id: await this.accounts.add(this.owners.of(body?.owner), handle) };
    } catch (error) {
      throw failure(error);
    }
  }

  /** Стартовий список про ШІ — кнопкою, коли в каналу ще нікого. */
  @Post("starter")
  @HttpCode(200)
  async starter(@Body() body: { owner?: unknown } | undefined) {
    try {
      return await this.accounts.addMany(this.owners.of(body?.owner), STARTER_PEOPLE);
    } catch (error) {
      throw failure(error);
    }
  }

  @Post("copy")
  @HttpCode(200)
  copy(@Body() body: { from?: unknown; owner?: unknown }) {
    const owner = this.owners.of(body?.owner);
    const from = typeof body?.from === "string" ? body.from : "";
    if (!from || from === owner) throw bad("вкажіть інший канал, чий список узяти");
    return { added: this.accounts.copy(from, owner) };
  }

  /**
   * `enabled` — читати чи пропускати; `notify` — дзвіночок, нове в підписки;
   * `note` — своя зноска, `null` чи порожня — прибрати.
   */
  @Patch("accounts/:id")
  edit(
    @Param("id") id: string,
    @Body() body: { enabled?: unknown; notify?: unknown; note?: unknown; owner?: unknown },
  ) {
    const hasEnabled = typeof body?.enabled === "boolean";
    const hasNotify = typeof body?.notify === "boolean";
    const hasNote = body !== undefined && "note" in body && (body.note === null || typeof body.note === "string");
    if (!hasEnabled && !hasNotify && !hasNote) throw bad("потрібне поле enabled, notify або note");
    const owner = this.owners.of(body.owner);
    const account = decodeURIComponent(id);
    try {
      if (hasNote) this.accounts.setNote(owner, account, body.note as string | null);
      if (hasEnabled) this.accounts.toggle(owner, account, body.enabled as boolean);
      if (hasNotify) this.accounts.setNotify(owner, account, body.notify as boolean);
    } catch (error) {
      throw failure(error);
    }
    return { ok: true };
  }

  /** Переклад українською: відповідь — коли готовий; `force` — скласти заново. */
  @Post("posts/:id/translation")
  @HttpCode(200)
  async translate(@Param("id") id: string, @Body() body: { force?: unknown } | undefined) {
    try {
      return await this.translations.translate(decodeURIComponent(id), body?.force === true);
    } catch (error) {
      throw failure(error);
    }
  }

  /** «Коротко» й оцінка під канал, як у новин: відповідь — коли все готове; `force` — скласти заново. */
  @Post("posts/:id/summary")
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

  @Delete("accounts/:id")
  drop(@Param("id") id: string, @Req() req: Request) {
    this.accounts.drop(this.owners.of(qs(req).get("owner")), decodeURIComponent(id));
    return { ok: true };
  }
}
