import { Body, Controller, HttpCode, Param, Post } from "@nestjs/common";
import { PublishActionsService, type AbAction, type PublishCardInput } from "../../application/actions/publish-actions.service";
import { JobViews } from "../../application/views/job-views.service";
import { httpFailure } from "./http-failure";

/** Картка відео перед публікацією та A/B-тест уже викладеного. */
@Controller("api/jobs/:id")
export class PublishController {
  constructor(
    private readonly publishing: PublishActionsService,
    private readonly views: JobViews,
  ) {}

  @Post("publish")
  @HttpCode(200)
  async card(@Param("id") jobId: string, @Body() body: PublishCardInput) {
    try {
      await this.publishing.apply(jobId, body ?? {});
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }

  @Post("ab")
  @HttpCode(200)
  async abTest(@Param("id") jobId: string, @Body() body: { action?: AbAction }) {
    try {
      await this.publishing.abTest(jobId, body?.action);
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }
}
