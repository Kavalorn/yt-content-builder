import { Injectable } from "@nestjs/common";
import { CHARS_PER_SEC } from "@ycb/contracts";
import { exists, writeFile } from "../../../../platform/files";
import type { JobState, JobStep } from "../../domain/job";
import { VideoNaming } from "../../domain/naming";
import { Timeline } from "../../domain/parse/timings";
import { ScriptBlocks } from "../../domain/script-blocks";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { JournalService } from "../journal/journal.service";
import { ScriptMeter, type PlanCheck } from "./script-meter";

/** Більше — уже не сценарій ролика, а книжка. */
const MAX_CHARS = 200_000;
/** Блок довший за це чанкер поділить, і акт перестане збігатися з блоком. */
const BLOCK_SPLIT_AT = 3150;
const PLAN_TIMEOUT_MS = 120_000;

export class ScriptEditError extends Error {
  override name = "ScriptEditError";

  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * Правка сценарію руками в картці кроку, поки він чекає «далі»: текст лягає
 * в той самий файл і міряється тим самим чанкером. Коли озвучка вже пішла,
 * новий текст розійшовся б із начитаним — тому лише на паузі.
 *
 * Другий вхід — `rewrite`: правка фрагмента вже на кроці озвучки. Там текст і
 * звук розходяться свідомо, до переозвучки, і стежить за цим крок озвучки.
 */
@Injectable()
export class ScriptEditService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly journal: JournalService,
    private readonly meter: ScriptMeter,
  ) {}

  /**
   * `how` — ким виправлено, для журналу; `artifacts` — що ще змінилось у
   * картці кроку разом із текстом (оцінка, за якою переписано).
   */
  async edit(jobId: string, raw: unknown, by: { how?: string; artifacts?: Record<string, unknown> } = {}): Promise<void> {
    await this.write(jobId, await this.editable(jobId), ScriptEditService.text(raw), { ...by, gauge: true });
  }

  /**
   * Новий текст сценарію з іншого кроку — правка фрагмента озвучки. Крок
   * «Сценарій» тут уже пройдено, тож паузи не вимагаємо, а за звук відповідає
   * той, хто кличе: аудіо переозвучиться наступним прогоном озвучки. Замір — за
   * темпом, без чанкера: людина чекає біля поля, а сервіс озвучки піднімається
   * десятки секунд.
   */
  async rewrite(jobId: string, raw: unknown, how: string): Promise<void> {
    await this.write(jobId, await this.present(jobId), ScriptEditService.text(raw), { how, gauge: false });
  }

  private async write(
    jobId: string,
    { step, state, scriptPath }: { step: JobStep; state: JobState; scriptPath: string },
    text: string,
    by: { how?: string; artifacts?: Record<string, unknown>; gauge: boolean },
  ): Promise<void> {
    await writeFile(scriptPath, `${text}\n`);
    const blocks = await this.meter.blocks(scriptPath);
    const { check, guessed } = by.gauge
      ? await this.measure(jobId, state, scriptPath, blocks)
      : { check: ScriptEditService.estimate(blocks), guessed: true };

    this.steps.setArtifacts(jobId, "script", {
      // Джерела й звіт моделі лишаються: змінився лише текст.
      ...ScriptEditService.artifacts(step),
      ...by.artifacts,
      chars: check.chars,
      blocks: blocks.length,
      chunks: check.chunks,
      estimatedSec: Math.round(check.estimatedSec),
      blockChars: blocks.map(ScriptBlocks.chars),
      editedAt: Date.now(),
    });
    this.jobs.patchState(jobId, { scriptChars: check.chars, scriptBlocks: blocks.length, estimatedSec: check.estimatedSec });

    this.journal.log(
      jobId,
      "script",
      `сценарій виправлено ${by.how ?? "вручну"}: ${check.chars} символів, ${blocks.length} блоків, ${check.chunks} чанків, ` +
        `${guessed ? "≈" : "~"}${Math.round(check.estimatedSec)} с`,
    );
    const oversized = blocks.filter((b) => ScriptBlocks.chars(b) > BLOCK_SPLIT_AT).length;
    if (oversized > 0) {
      this.journal.log(
        jobId,
        "script",
        `${oversized} блок(ів) довші за ${BLOCK_SPLIT_AT} символів — чанкер поділить їх, і акти вже не збігатимуться з блоками (межа блоку — рядок ${Timeline.BLOCK_MARK})`,
        "warn",
      );
    }
    const faults = ScriptBlocks.pairFaults(text);
    if (faults.length > 0) {
      this.journal.log(
        jobId,
        "script",
        `пар {як пишеться|як читається}, що не склались: ${faults.length} — ${faults.map((f) => `«${f}»`).join("; ")}`,
        "warn",
      );
    }
    this.journal.stateChanged(jobId);
  }

  /** Крок чекає «далі», і файл сценарію на місці; інакше — відмова з причиною. */
  async editable(jobId: string): Promise<{ step: JobStep; state: JobState; scriptPath: string }> {
    const target = await this.present(jobId);
    if (target.step.status !== "waiting") {
      throw new ScriptEditError(`сценарій правиться, поки крок чекає на «далі», а зараз він у стані «${target.step.status}»`, 409);
    }
    return target;
  }

  /** Файл сценарію на місці — стан кроку не важить. */
  private async present(jobId: string): Promise<{ step: JobStep; state: JobState; scriptPath: string }> {
    if (!this.jobs.get(jobId)) throw new ScriptEditError("немає такої задачі", 404);
    const step = this.steps.get(jobId, "script");
    if (!step) throw new ScriptEditError("у задачі немає кроку сценарію", 404);
    const state = this.jobs.state(jobId);
    const scriptPath = state.scriptPath;
    if (!scriptPath || state.videoNo === undefined || !(await exists(scriptPath))) {
      throw new ScriptEditError("файлу сценарію немає — перепишіть крок", 409);
    }
    return { step, state, scriptPath };
  }

  /** Текст уже на диску; без чанкера лічильники — оцінкою, і про це сказано. */
  private async measure(jobId: string, state: JobState, scriptPath: string, blocks: string[]) {
    try {
      const check = await this.meter.plan(VideoNaming.dirName(state.videoNo!), scriptPath, AbortSignal.timeout(PLAN_TIMEOUT_MS));
      return { check, guessed: false };
    } catch (error) {
      this.journal.log(
        jobId,
        "script",
        `чанкер озвучки не відповів (${error instanceof Error ? error.message : String(error)}) — довжина оцінена за темпом`,
        "warn",
      );
      return { check: ScriptEditService.estimate(blocks), guessed: true };
    }
  }

  private static text(raw: unknown): string {
    if (typeof raw !== "string") throw new ScriptEditError("текст сценарію має бути рядком", 400);
    const text = raw.replace(/\r\n?/g, "\n").trim();
    if (!text) throw new ScriptEditError("порожній сценарій — озвучувати нічого", 400);
    if (text.length > MAX_CHARS) throw new ScriptEditError(`задовгий сценарій: ${text.length} символів, межа — ${MAX_CHARS}`, 400);
    return text;
  }

  static artifacts(step: JobStep): Record<string, unknown> {
    try {
      return JSON.parse(step.artifacts_json ?? "{}") as Record<string, unknown>;
    } catch {
      return {};
    }
  }

  /** Та сама арифметика, що в `q.plan`: блок до 3150 символів — один чанк. */
  private static estimate(blocks: string[]): PlanCheck {
    const lengths = blocks.map(ScriptBlocks.chars);
    const chars = lengths.reduce((n, l) => n + l, 0);
    const chunks = lengths.reduce(
      (n, l) => n + Math.max(Math.ceil(l / BLOCK_SPLIT_AT), Math.round(l / 2625) || 1),
      0,
    );
    return { chars, chunks, estimatedSec: chars / CHARS_PER_SEC };
  }
}
