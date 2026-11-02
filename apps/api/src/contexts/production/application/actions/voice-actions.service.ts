import { Injectable } from "@nestjs/common";
import { SCRIPT_BLOCK_SPLIT, type VoiceChunk, type VoiceChunkTake } from "@ycb/contracts";
import { STEP_TITLES } from "../../../../platform/config";
import { exists, readText } from "../../../../platform/files";
import type { JobState, JobStep } from "../../domain/job";
import { Timeline, type Act } from "../../domain/parse/timings";
import { ScriptBlocks } from "../../domain/script-blocks";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { JobRequestError } from "../jobs/job-request.error";
import { JournalService } from "../journal/journal.service";
import { VoiceStep } from "../pipeline/steps/voice.step";
import { JobQueue } from "../queue/job-queue.service";
import { ScriptEditService } from "../script/script-edit.service";

/** Те, що крок озвучки кладе в артефакти про кожен чанк. */
type ChunkReport = { id: number; similarity?: number | null; problems?: string[] };

/** Довший блок чанкер поділить — і номери всіх наступних чанків зсунуться. */
const BLOCK_SPLIT_AT = 3150;
/** Стільки ж, скільки приймає сервіс озвучки (`tts_service.takes.TAKES_MAX`). */
const TAKES_MAX = 5;

/**
 * Озвучка на паузі: які в ній чанки, новий дубль одного чи всіх — і правка
 * тексту фрагмента.
 *
 * Дубль — не правка на місці, а прогін кроку: сервіс озвучки тримає відеокарту,
 * і йти до нього повз чергу означало б зіткнутися з чужою задачею.
 *
 * Текст фрагмента правиться в самому сценарії: блок k — це чанк k (див.
 * `ScriptBlocks`). Сценарій лишається єдиним джерелом і для звуку, і для сцен,
 * і для опису, а сервіс озвучки сам перегенерує чанк, текст якого розійшовся з
 * начитаним. До переозвучки фрагмент позначено в `voiceEdits`.
 */
@Injectable()
export class VoiceActionsService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly queue: JobQueue,
    private readonly journal: JournalService,
    private readonly scripts: ScriptEditService,
  ) {}

  /** Межі й текст — із `timeline.csv` склейки, оцінки QC — з артефактів кроку, текст до правки — зі сценарію. */
  async chunks(jobId: string): Promise<VoiceChunk[]> {
    if (!this.jobs.get(jobId)) throw new JobRequestError("немає такої задачі", 404);
    const step = this.steps.get(jobId, "voice");
    if (!step) throw new JobRequestError("у задачі немає кроку озвучки", 404);

    const state = this.jobs.state(jobId);
    const acts = await VoiceActionsService.acts(state);
    if (!acts.length || state.videoNo === undefined) return [];
    const blocks = await VoiceActionsService.blocks(state, acts);
    const edits = state.voiceEdits ?? {};

    const reports = new Map(VoiceActionsService.reports(step).map((r) => [r.id, r]));
    const takes = VoiceActionsService.takes(step);
    return acts.map((act, i) => {
      const report = reports.get(act.id);
      const original = edits[String(act.id)];
      const own = takes[String(act.id)] ?? [];
      return {
        id: act.id,
        start: act.start,
        end: act.end,
        text: act.text,
        wav: VoiceStep.chunkWav(state.videoNo!, act.id),
        similarity: report?.similarity ?? null,
        problems: report?.problems ?? [],
        script: blocks?.[i] ?? null,
        edited: original !== undefined,
        original: original ?? null,
        takes: own,
        take: own.find((t) => t.chosen)?.take ?? null,
      };
    });
  }

  /**
   * Лише поки озвучка чекає «далі»: після неї по таймінгах уже пішли музика й
   * сцени, і новий дубль розійшовся б із ними. Після дубля крок знову спиняється
   * на прослуховуванні — навіть якщо його встигли перемкнути на «авто».
   *
   * `rawTakes` — скільки дублів: кожен окремим проходом моделі, у склейці перший,
   * решту видно в рядку чанка, щоб обрати.
   */
  regen(jobId: string, raw: unknown, rawTakes?: unknown): void {
    if (!this.jobs.get(jobId)) throw new JobRequestError("немає такої задачі", 404);
    const step = this.steps.get(jobId, "voice");
    if (!step) throw new JobRequestError("у задачі немає кроку озвучки", 404);
    if (this.queue.inFlight(jobId)) throw new JobRequestError("задача вже в черзі — дочекайтесь її", 409);
    if (step.status !== "waiting") {
      throw new JobRequestError(`чанк переозвучується, поки озвучка чекає на «далі», а зараз крок у стані «${step.status}»`, 409);
    }

    const id = Number(raw);
    if (!Number.isInteger(id)) throw new JobRequestError("номер чанка має бути цілим числом");
    if (!VoiceActionsService.reports(step).some((r) => r.id === id)) throw new JobRequestError(`немає чанка #${id}`, 404);
    const takes = VoiceActionsService.takeCount(rawTakes);

    this.jobs.patchState(jobId, { voiceRegen: [id], voiceTakes: takes });
    this.steps.setMode(jobId, "voice", "confirm");
    this.steps.setStatus(jobId, "voice", "pending");
    this.journal.log(
      jobId,
      "voice",
      `${STEP_TITLES.voice}: ${takes ? `${takes} дублі` : "новий дубль"} чанка #${id} — у черзі`,
    );
    this.queue.enqueue(jobId);
    this.journal.stateChanged(jobId);
  }

  /**
   * Поставити в склейку інший дубль чанка. Генерувати нічого: сервіс озвучки
   * лише копіює дубль на місце чанка й перескладає озвучку з таймінгами. На
   * прийнятій озвучці кроки після неї теж пройдуть наново — таймінги вже інші.
   */
  chooseTake(jobId: string, rawChunk: unknown, rawTake: unknown): void {
    const step = this.idle(jobId);
    const id = Number(rawChunk);
    const take = Number(rawTake);
    if (!Number.isInteger(id) || !Number.isInteger(take)) throw new JobRequestError("номери чанка й дубля мають бути цілими");
    const own = VoiceActionsService.takes(step)[String(id)] ?? [];
    const chosen = own.find((t) => t.take === take);
    if (!chosen) throw new JobRequestError(`у чанка #${id} немає дубля ${take}`, 404);
    if (chosen.chosen) throw new JobRequestError(`дубль ${take} чанка #${id} уже в склейці`, 409);

    const choose = { ...(this.jobs.state(jobId).voiceChoose ?? {}), [String(id)]: take };
    this.jobs.patchState(jobId, { voiceChoose: choose });
    this.queueVoice(jobId, step, `у склейку — дубль ${take} чанка #${id}, без генерації`);
  }

  /**
   * Уся озвучка наново — кожен чанк новим дублем. «Перезапустити» цього не
   * робить: готові чанки воно бере з диска, а той самий seed дав би той самий
   * звук. Тут кожен чанк іде з іншим seed, як «новий дубль», лише всі разом.
   */
  regenAll(jobId: string): void {
    const step = this.idle(jobId);
    const ids = VoiceActionsService.reports(step).map((r) => r.id);
    if (ids.length === 0) throw new JobRequestError("озвучки ще немає — перезапустіть крок", 409);
    this.requeue(jobId, step, ids, `уся озвучка наново — ${ids.length} чанк(ів) новими дублями`);
  }

  /**
   * Галочки на фрагментах — у стан задачі, а не лише у вкладку: їх ставлять,
   * слухаючи озвучку, і до переозвучки може минути й перезавантаження сторінки.
   * Приходить увесь список відмічених — порожній знімає всі.
   */
  mark(jobId: string, raw: unknown): void {
    const step = this.idle(jobId);
    if (!Array.isArray(raw)) throw new JobRequestError("відмічені фрагменти — списком номерів");
    const ids = raw.map(Number);
    if (ids.some((id) => !Number.isInteger(id))) throw new JobRequestError("номери чанків мають бути цілими числами");
    const known = new Set(VoiceActionsService.reports(step).map((r) => r.id));
    const missing = ids.filter((id) => !known.has(id));
    if (missing.length) throw new JobRequestError(`немає чанка ${missing.map((id) => `#${id}`).join(", ")}`, 404);

    const marked = [...new Set(ids)].sort((a, b) => a - b);
    this.jobs.patchState(jobId, { voiceMarked: marked.length ? marked : undefined });
    this.journal.stateChanged(jobId);
  }

  /**
   * Змінені фрагменти — завжди, бо без переозвучки «далі» не пустить, — і
   * відмічені галочкою, хоч текст у них і не мінявся. Усі разом — новими
   * дублями одним прогоном.
   */
  regenMarked(jobId: string, rawTakes?: unknown): void {
    const step = this.idle(jobId);
    const takes = VoiceActionsService.takeCount(rawTakes);
    const known = new Set(VoiceActionsService.reports(step).map((r) => r.id));
    const state = this.jobs.state(jobId);
    const edited = Object.keys(state.voiceEdits ?? {})
      .map(Number)
      .filter((id) => known.has(id));
    const picked = (state.voiceMarked ?? []).filter((id) => known.has(id));
    const ids = [...new Set([...edited, ...picked])].sort((a, b) => a - b);
    if (ids.length === 0) throw new JobRequestError("нічого не змінено й не відмічено", 409);

    const marked = ids.filter((id) => !edited.includes(id));
    const what = [
      edited.length ? `змінені ${edited.map((id) => `#${id}`).join(", ")}` : "",
      marked.length ? `відмічені ${marked.map((id) => `#${id}`).join(", ")}` : "",
    ].filter(Boolean);
    this.requeue(jobId, step, ids, `фрагменти наново${takes ? ` по ${takes} дублі` : ""} — ${what.join("; ")}`, takes);
  }

  /**
   * Новий текст фрагмента — у сценарій, на місце його блоку. Звук лишається
   * старим, доки фрагмент не переозвучать; повернутий до початкового текст
   * знімає позначку сам.
   */
  async editChunk(jobId: string, rawId: unknown, rawText: unknown): Promise<void> {
    const step = this.idle(jobId);
    const id = Number(rawId);
    if (!Number.isInteger(id)) throw new JobRequestError("номер чанка має бути цілим числом");
    const text = VoiceActionsService.blockText(rawText);

    const state = this.jobs.state(jobId);
    const acts = await VoiceActionsService.acts(state);
    const index = acts.findIndex((a) => a.id === id);
    if (index < 0 || !VoiceActionsService.reports(step).some((r) => r.id === id)) {
      throw new JobRequestError(`немає чанка #${id}`, 404);
    }
    const blocks = await VoiceActionsService.blocks(state, acts);
    if (!blocks) {
      throw new JobRequestError("блоки сценарію не збігаються з чанками озвучки — фрагмент тут не правиться", 409);
    }
    const current = blocks[index]!;
    if (current === text) return;

    const edits = { ...(state.voiceEdits ?? {}) };
    const original = edits[String(id)] ?? current;
    if (original === text) delete edits[String(id)];
    else edits[String(id)] = original;

    const script = await readText(state.scriptPath!);
    await this.scripts.rewrite(jobId, ScriptBlocks.replace(script, index, text), `у фрагменті озвучки #${id}`);
    this.jobs.patchState(jobId, { voiceEdits: Object.keys(edits).length ? edits : undefined });
    this.journal.log(
      jobId,
      "voice",
      original === text
        ? `фрагмент #${id}: текст повернуто до озвученого`
        : `фрагмент #${id}: текст змінено — аудіо ще старе, фрагмент треба перегенерувати`,
    );
    this.journal.stateChanged(jobId);
  }

  /** Озвучка є, і зараз нічого не робиться: її можна правити й ставити в чергу. */
  private idle(jobId: string): JobStep {
    if (!this.jobs.get(jobId)) throw new JobRequestError("немає такої задачі", 404);
    const step = this.steps.get(jobId, "voice");
    if (!step) throw new JobRequestError("у задачі немає кроку озвучки", 404);
    if (this.queue.inFlight(jobId)) throw new JobRequestError("задача вже в черзі — дочекайтесь її", 409);
    if (step.status === "running" || step.status === "pending") {
      throw new JobRequestError("озвучка вже в роботі — дочекайтесь її", 409);
    }
    return step;
  }

  /** Названі чанки — новими дублями (`takes` — скількома), і крок спиниться на прослуховуванні. */
  private requeue(jobId: string, step: JobStep, ids: number[], what: string, takes?: number): void {
    this.jobs.patchState(jobId, { voiceRegen: ids, voiceTakes: takes });
    this.queueVoice(jobId, step, what);
  }

  /**
   * Озвучка — у чергу з тим, що вже замовлено в стані, і крок спиниться на
   * прослуховуванні. На паузі решта кроків ще не рушала. Після «далі» музика,
   * ассети й сцени вже пішли за старими таймінгами — тоді вони скидаються разом
   * з озвучкою, як при «перезапустити».
   */
  private queueVoice(jobId: string, step: JobStep, what: string): void {
    if (step.status === "waiting") {
      this.steps.setStatus(jobId, "voice", "pending");
    } else {
      this.steps.resetFrom(jobId, "voice");
      this.jobs.patchState(jobId, { scenesAccepted: undefined });
    }
    this.steps.setMode(jobId, "voice", "confirm");
    this.journal.log(
      jobId,
      "voice",
      `${STEP_TITLES.voice}: ${what}${step.status === "waiting" ? "" : ", кроки після неї теж наново"} — у черзі`,
    );
    this.queue.enqueue(jobId);
    this.journal.stateChanged(jobId);
  }

  private static async acts(state: JobState): Promise<Act[]> {
    const { timelineCsv } = state;
    if (!timelineCsv || !(await exists(timelineCsv))) return [];
    return Timeline.parseCsv(await readText(timelineCsv));
  }

  /** Блоки сценарію — лише коли їх стільки ж, скільки чанків: тоді блок k і є чанк k. */
  private static async blocks(state: JobState, acts: Act[]): Promise<string[] | null> {
    if (!state.scriptPath || !(await exists(state.scriptPath))) return null;
    const blocks = ScriptBlocks.of(await readText(state.scriptPath));
    return blocks.length === acts.length ? blocks : null;
  }

  /** Текст блоку: без межі блоку всередині й не довший за чанк — інакше зсунуться номери всіх чанків далі. */
  private static blockText(raw: unknown): string {
    if (typeof raw !== "string") throw new JobRequestError("текст фрагмента має бути рядком");
    const text = raw
      .replace(/\r\n?/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (!text) throw new JobRequestError("порожній фрагмент — озвучувати нічого");
    if (SCRIPT_BLOCK_SPLIT.test(text)) {
      throw new JobRequestError(`рядок ${Timeline.BLOCK_MARK} ділить сценарій на блоки — у фрагменті його не має бути`);
    }
    if (ScriptBlocks.chars(text) > BLOCK_SPLIT_AT) {
      throw new JobRequestError(
        `фрагмент довший за ${BLOCK_SPLIT_AT} символів (${ScriptBlocks.chars(text)}) — чанкер поділить його, і номери чанків далі зсунуться`,
      );
    }
    return text;
  }

  /** Скільки дублів: ціле від 1 до `TAKES_MAX`. Один — `undefined`: так і пишеться в стан. */
  private static takeCount(raw: unknown): number | undefined {
    if (raw === undefined || raw === null) return undefined;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > TAKES_MAX) {
      throw new JobRequestError(`дублів — ціле число від 1 до ${TAKES_MAX}`);
    }
    return n > 1 ? n : undefined;
  }

  /** Дублі чанків з артефактів кроку: номер чанка → дублі. */
  private static takes(step: JobStep): Record<string, VoiceChunkTake[]> {
    try {
      const artifacts = JSON.parse(step.artifacts_json ?? "{}") as { takes?: Record<string, VoiceChunkTake[]> };
      return artifacts.takes && typeof artifacts.takes === "object" ? artifacts.takes : {};
    } catch {
      return {};
    }
  }

  private static reports(step: JobStep): ChunkReport[] {
    try {
      const artifacts = JSON.parse(step.artifacts_json ?? "{}") as { chunks?: ChunkReport[] };
      return Array.isArray(artifacts.chunks) ? artifacts.chunks : [];
    } catch {
      return [];
    }
  }
}
