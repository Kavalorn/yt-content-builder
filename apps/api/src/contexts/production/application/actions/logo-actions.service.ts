import { Injectable } from "@nestjs/common";
import type { LogoHunt, LogoHuntReplaced } from "@ycb/contracts";
import type { Upload } from "../../../../platform/upload";
import {
  LogoHuntService,
  type BrandLogo,
  type HuntOwner,
  type HuntTarget,
  type LogoSource,
} from "../../../library/public-api";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { JobRequestError } from "../jobs/job-request.error";
import { JournalService } from "../journal/journal.service";

type AssetsArtifacts = { logos?: BrandLogo[] } & Record<string, unknown>;

/**
 * Знаки на кроці «Розкладка ассетів», які людині не підійшли: Claude шукає
 * інші, людина вибирає — або ставить свій файл. Бібліотека спільна, тож заміна йде туди ж, куди й
 * зі сторінки бібліотеки, — тут лише звіт кроку дізнається про новий файл,
 * а виклик ляже у витрати задачі.
 */
@Injectable()
export class LogoActionsService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly journal: JournalService,
    private readonly apps: VideoAppDirectory,
    private readonly hunts: LogoHuntService,
  ) {}

  /** `brands` — назви брендів зі звіту кроку: і ті, чий знак не підійшов, і ті, чийого не знайшлось. */
  async start(jobId: string, body: { brands?: unknown; note?: unknown }): Promise<LogoHunt[]> {
    const names = new Set(Array.isArray(body?.brands) ? body.brands.filter((b): b is string => typeof b === "string") : []);
    const targets: HuntTarget[] = this.logos(jobId)
      .filter((l) => names.has(l.name))
      .map((l) => ({ brand: l.name, aliases: l.aliases, set: l.file?.set ?? null, file: l.file?.name ?? null }));
    if (targets.length === 0) throw new JobRequestError("не вибрано жодного знаку зі звіту кроку");
    await this.guard(() => this.hunts.start(targets, body?.note, this.owner(jobId)));
    return this.hunts.list(jobId);
  }

  async apply(jobId: string, huntId: string, body: { picks?: unknown; again?: unknown; note?: unknown }): Promise<LogoHunt[]> {
    this.logos(jobId);
    const hunt = await this.hunts.get(huntId);
    if (!hunt || hunt.jobId !== jobId) throw new JobRequestError("немає такого пошуку в задачі", 404);

    const again = body?.again === true ? { owner: this.owner(jobId), note: body.note } : null;
    const { replaced } = await this.guard(() => this.hunts.apply(huntId, body?.picks, again));
    this.record(jobId, replaced, "claude");
    return this.hunts.list(jobId);
  }

  /** Свій файл людини на місце знаку бренду (чи бренду, чийого знаку не знайшлось). */
  async replace(jobId: string, brand: unknown, upload: Upload): Promise<void> {
    const target = this.target(jobId, brand);
    this.record(jobId, [{ brand: target.brand, file: await this.guard(() => this.hunts.put(target, upload)) }], "manual");
  }

  /** Картинка, перетягнута зі сторінки в браузері. */
  async replaceFromUrl(jobId: string, body: { brand?: unknown; url?: unknown; name?: unknown }): Promise<void> {
    const target = this.target(jobId, body?.brand);
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    if (!url) throw new JobRequestError("потрібна адреса картинки в полі url");
    const hint = typeof body?.name === "string" ? body.name : "";
    const file = await this.guard(() => this.hunts.putFromUrl(target, url, hint));
    this.record(jobId, [{ brand: target.brand, file }], "manual");
  }

  private target(jobId: string, brand: unknown): HuntTarget {
    const logo = this.logos(jobId).find((l) => l.name === brand);
    if (!logo) throw new JobRequestError(`у звіті кроку немає бренду «${String(brand)}»`, 404);
    return { brand: logo.name, aliases: logo.aliases, set: logo.file?.set ?? null, file: logo.file?.name ?? null };
  }

  /** Новий файл з'явився в бібліотеці саме зараз — для звіту він «доданий», хоч би яким був старий. */
  private record(jobId: string, replaced: LogoHuntReplaced[], source: LogoSource): void {
    if (replaced.length === 0) return;
    const step = this.steps.get(jobId, "assets");
    const artifacts = LogoActionsService.artifacts(step?.artifacts_json);
    const logos = (artifacts.logos ?? []).map((logo): BrandLogo => {
      const r = replaced.find((x) => x.brand === logo.name);
      return r ? { name: logo.name, status: "added", aliases: logo.aliases, file: r.file, source, replacedAt: Date.now() } : logo;
    });
    this.steps.setArtifacts(jobId, "assets", { ...artifacts, logos });
    const how = source === "manual" ? "своїм файлом" : "вибраним із пошуку";
    this.journal.log(jobId, "assets", `логотипи: замінено ${how} — ${replaced.map((r) => `${r.brand} (${r.file.name})`).join(", ")}`);
    this.journal.stateChanged(jobId);
  }

  private async guard<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    }
  }

  private owner(jobId: string): HuntOwner {
    const job = this.jobs.get(jobId)!;
    return {
      jobId,
      key: "assets",
      // Як і решта викликів задачі — з теки каналу.
      cwd: this.apps.ofJob(job).root,
      cost: (usd) => this.jobs.addCost(jobId, "assets", usd),
      log: (line, level = "info") => this.journal.log(jobId, "assets", `логотипи: ${line}`, level),
    };
  }

  private logos(jobId: string): BrandLogo[] {
    if (!this.jobs.get(jobId)) throw new JobRequestError("немає такої задачі", 404);
    const step = this.steps.get(jobId, "assets");
    if (!step) throw new JobRequestError("у задачі немає кроку розкладки ассетів", 404);
    return LogoActionsService.artifacts(step.artifacts_json).logos ?? [];
  }

  private static artifacts(json: string | null | undefined): AssetsArtifacts {
    try {
      const parsed = json ? (JSON.parse(json) as unknown) : null;
      return parsed && typeof parsed === "object" ? (parsed as AssetsArtifacts) : {};
    } catch {
      return {};
    }
  }
}
