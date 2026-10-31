import { Body, Controller, HttpCode, Param, Patch, Post, Put, Res } from "@nestjs/common";
import type { Response } from "express";
import type { StepKey, StepMode } from "../../../../platform/config";
import { StepControlService, type Approval } from "../../application/actions/step-control.service";
import { SceneNotesService } from "../../application/script/scene-notes.service";
import { ScriptEditService } from "../../application/script/script-edit.service";
import { ScriptReviewService } from "../../application/script/script-review.service";
import { JobViews } from "../../application/views/job-views.service";
import { httpFailure } from "./http-failure";

/**
 * Дії над кроками: підтвердити, перезапустити, спинити, продовжити. Помилка
 * тут не показує застарілий екран, а займає відеокарту — тому окремо від читання.
 */
@Controller("api/jobs/:id")
export class StepsController {
  constructor(
    private readonly control: StepControlService,
    private readonly scripts: ScriptEditService,
    private readonly sceneNotes: SceneNotesService,
    private readonly reviews: ScriptReviewService,
    private readonly views: JobViews,
  ) {}

  @Post("approve")
  @HttpCode(200)
  approve(@Param("id") jobId: string, @Body() body: Approval) {
    return this.act(jobId, () => this.control.approve(jobId, body));
  }

  @Post("retry")
  @HttpCode(200)
  retry(@Param("id") jobId: string, @Body() body: { step?: StepKey }) {
    return this.act(jobId, () => this.control.retry(jobId, body?.step));
  }

  /** Задачі може вже не бути — тоді у відповіді `null`, як і раніше. */
  @Post("cancel")
  @HttpCode(200)
  cancel(@Param("id") jobId: string, @Res() res: Response) {
    this.control.cancel(jobId);
    res.json(this.views.payload(jobId));
  }

  @Post("resume")
  @HttpCode(200)
  resume(@Param("id") jobId: string) {
    return this.act(jobId, () => this.control.resume(jobId));
  }

  /** Лише поки крок чекає «далі»; модель не кличеться. */
  @Put("script")
  @HttpCode(200)
  async editScript(@Param("id") jobId: string, @Body() body: { text?: unknown } | undefined) {
    try {
      await this.scripts.edit(jobId, body?.text);
    } catch (error) {
      throw httpFailure(error, 500);
    }
    return this.views.payload(jobId);
  }

  /** Опис сцен, вставлений руками; модель не кличеться. Крок, що чекав тексту, іде далі. */
  @Put("scene-notes")
  @HttpCode(200)
  async editSceneNotes(@Param("id") jobId: string, @Body() body: { text?: unknown } | undefined) {
    try {
      await this.sceneNotes.save(jobId, body?.text);
    } catch (error) {
      throw httpFailure(error, 500);
    }
    return this.views.payload(jobId);
  }

  /** Модель оцінює сценарій як ролик для каналу; текст не міняється. Відповідь — коли оцінка готова. */
  @Post("script/review")
  @HttpCode(200)
  async reviewScript(@Param("id") jobId: string) {
    try {
      await this.reviews.review(jobId);
    } catch (error) {
      throw httpFailure(error, 500);
    }
    return this.views.payload(jobId);
  }

  /** Переписати сценарій за вибраними зауваженнями оцінки — лише поки крок чекає «далі». */
  @Post("script/fix")
  @HttpCode(200)
  async fixScript(@Param("id") jobId: string, @Body() body: { issues?: unknown } | undefined) {
    try {
      await this.reviews.fix(jobId, body?.issues);
    } catch (error) {
      throw httpFailure(error, 500);
    }
    return this.views.payload(jobId);
  }

  @Post("steps/:key/stop")
  @HttpCode(200)
  stop(@Param("id") jobId: string, @Param("key") key: string) {
    return this.act(jobId, () => this.control.stop(jobId, key as StepKey));
  }

  @Post("steps/:key/resume")
  @HttpCode(200)
  resumeStep(@Param("id") jobId: string, @Param("key") key: string) {
    return this.act(jobId, () => this.control.resumeStep(jobId, key as StepKey));
  }

  @Patch("steps/:key")
  setMode(@Param("id") jobId: string, @Param("key") key: string, @Body() body: { mode?: StepMode }, @Res() res: Response) {
    try {
      this.control.setMode(jobId, key as StepKey, body?.mode);
    } catch (error) {
      throw httpFailure(error);
    }
    res.json(this.views.payload(jobId));
  }

  private act(jobId: string, action: () => void) {
    try {
      action();
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }
}
