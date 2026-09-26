import { Body, Controller, Delete, HttpCode, Param, Post, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { AnyFilesInterceptor } from "@nestjs/platform-express";
import { bad } from "../../../../platform/http/errors";
import { upload } from "../../../../platform/http/request";
import type { Upload } from "../../../../platform/upload";
import { JobNotesService } from "../../application/jobs/job-notes.service";
import { JobViews } from "../../application/views/job-views.service";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { httpFailure } from "./http-failure";

/** Замітки до задачі: JSON (лише текст) або multipart (текст із картинками). */
@Controller("api/jobs/:id/notes")
export class JobNotesController {
  constructor(
    private readonly jobs: JobRepository,
    private readonly notes: JobNotesService,
    private readonly views: JobViews,
  ) {}

  @Post()
  @HttpCode(200)
  @UseInterceptors(AnyFilesInterceptor())
  async add(@Param("id") jobId: string, @Body() body: { text?: unknown }, @UploadedFiles() files: Express.Multer.File[] = []) {
    const job = this.jobs.get(jobId);
    if (!job) throw bad("немає такої задачі", 404);
    const picked = files
      .filter((f) => f.fieldname === "shot")
      .map((f) => upload(f))
      .filter((f): f is Upload => f !== null);
    try {
      await this.notes.add(job, body?.text, picked);
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }

  @Delete(":noteId")
  async remove(@Param("id") jobId: string, @Param("noteId") noteId: string) {
    if (!this.jobs.get(jobId)) throw bad("немає такої задачі", 404);
    try {
      await this.notes.remove(jobId, noteId);
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }
}
