import { Injectable } from "@nestjs/common";
import type { YouTubeChannel } from "@ycb/contracts";
import { appRel } from "../../../../platform/config";
import {
  AbTestRules,
  AbTestService,
  CardRules,
  CardSections,
  CardService,
  CardSuggester,
  ChannelCatalog,
  Description,
  YouTubeVideosApi,
  type Card,
  type CardInput,
} from "../../../publishing/public-api";
import { PublishStep } from "../pipeline/steps/publish.step";
import type { Job, JobState, JobStep } from "../../domain/job";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { CaptionTrackService } from "../captions/caption-track.service";
import { JobNamingService } from "../job-naming.service";
import { JobRequestError } from "../jobs/job-request.error";
import { JournalService } from "../journal/journal.service";
import { JobQueue } from "../queue/job-queue.service";
import { ThumbFiles } from "../thumb/thumb-files";
import { ThumbActionsService } from "./thumb-actions.service";

const SUGGEST_TIMEOUT_MS = 600_000;
/** Уточнення до «Ще варіанти» — кілька речень, не бриф. */
const HOOK_NOTE_MAX = 500;
/** Скільки показаних перших рядків пам'ятати, щоб не повторювались. */
const HOOK_SEEN_MAX = 40;
const AB_SETTLE_TIMEOUT_MS = 60_000;
/** Поля, за якими панель відрізняє «вже на каналі» від «ще ні». */
const PUBLISHED_FIELDS = [
  "videoId",
  "url",
  "studioUrl",
  "publishedAt",
  "privacyStatus",
  "scheduledAt",
  "uploadStatus",
  "thumbOk",
  "captions",
  "monetize",
];

export type PublishAction =
  | "save"
  | "describe"
  | "retitle"
  | "rehook"
  | "publish"
  | "again"
  | "reschedule"
  | "channel"
  | "promote"
  | "swap"
  | "monetized"
  | "captions";

export type PublishCardInput = CardInput & {
  /** Канал, на який перевести відео, — для `channel`. */
  channel?: string;
  /** Варіант тесту: 0 — B, 1 — C. Для `promote` він стає головним, для `swap` — міняється з попереднім. */
  variant?: number;
  /** Для `rehook`: чого людина хоче від нових варіантів, своїми словами. */
  note?: unknown;
  action?: PublishAction;
};

export type AbAction = "launch" | "settle" | "reset" | "retitle" | "swap";

export type AbTestInput = {
  action?: AbAction;
  /** Для `retitle`: по одній на мініатюру, A перша. */
  titles?: unknown;
  /** Для `swap`: які два варіанти (0 — A) міняються місцями. */
  from?: unknown;
  to?: unknown;
};

type CardContext = {
  job: Job;
  step: JobStep;
  state: JobState;
  card: Card;
  patch: JobState;
  /** Старе вивантаження стерли з каналу — його слід у стані й на панелі забуто. */
  forgotten?: boolean;
};

/**
 * Картка відео перед публікацією. `publish` лише виставляє одноразовий
 * дозвіл — вантажить сам крок у черзі. Опис модель підставляє одразу, а назву
 * лише пропонує: її видно в стрічці, і підміняти мовчки не можна.
 */
@Injectable()
export class PublishActionsService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly queue: JobQueue,
    private readonly journal: JournalService,
    private readonly cards: CardService,
    private readonly sections: CardSections,
    private readonly suggester: CardSuggester,
    private readonly channels: ChannelCatalog,
    private readonly videos: YouTubeVideosApi,
    private readonly abTests: AbTestService,
    private readonly apps: VideoAppDirectory,
    private readonly naming: JobNamingService,
    private readonly files: ThumbFiles,
    private readonly thumbs: ThumbActionsService,
    private readonly tracks: CaptionTrackService,
  ) {}

  async apply(jobId: string, body: PublishCardInput): Promise<void> {
    const job = this.known(jobId);
    const step = this.steps.get(jobId, "publish");
    if (!step) throw new JobRequestError("крок не заведено в цій задачі", 404);

    const action = body?.action ?? "save";
    // Позначка про Studio, а не правка картки: картку викладеного відео вже не перевіряють.
    if (action === "monetized") return this.monetized(job, step, body.monetize !== false);
    // Канал і обмін варіанта — лише картка й файли; решта не під прогоном.
    if (action !== "save" && action !== "channel" && action !== "promote" && action !== "swap" && this.queue.isRunning(jobId)) {
      throw new JobRequestError("задача працює — дочекайтесь або зупиніть її", 409);
    }

    const state = this.jobs.state(jobId);
    const sane = CardRules.sanitize(body, this.cards.of(job, state), this.cards.contactFor(job));
    if (!sane.ok) throw new JobRequestError(sane.error);
    const ctx: CardContext = { job, step, state, card: sane.value, patch: CardService.patch(sane.value) };

    if (action === "promote") await this.promote(ctx, body.variant);
    if (action === "swap") PublishActionsService.swapVariants(ctx, body.variant);
    if (action === "describe" || action === "retitle") await this.suggest(ctx, action);
    if (action === "rehook") await this.rehook(ctx, body.note);
    if (action === "publish") await this.confirm(ctx);
    if (action === "reschedule") await this.reschedule(ctx);
    if (action === "captions") await this.captions(ctx);
    if (action === "channel") this.moveToChannel(ctx, body.channel);
    if (action === "again") PublishActionsService.forget(ctx.patch);

    this.jobs.patchState(jobId, ctx.patch);
    this.followTitle(job, ctx.patch.publishTitle);
    // Обмін переклав файли мініатюри — її крок має показати нову головну.
    if (action === "promote" || action === "swap") this.thumbs.refreshArtifacts(jobId);
    this.refreshArtifacts(ctx, action);

    if (action === "publish") {
      // `interacted` не чіпаємо: у режимі «підтвердити» крок спиниться ще раз ПІСЛЯ вивантаження.
      this.steps.setStatus(jobId, "publish", "pending");
      this.queue.enqueue(jobId);
    } else if (action === "again") {
      this.steps.resetFrom(jobId, "publish");
      this.queue.enqueue(jobId);
    }
    this.journal.stateChanged(jobId);
  }

  /**
   * Монетизацію вмикають у Studio — тут лише позначка, що це зроблено (`on`)
   * чи що для цього відео її не буде. Без позначки задача не закривається.
   */
  private monetized(job: Job, step: JobStep, on: boolean): void {
    const state = this.jobs.state(job.id);
    const videoId = state.publishVideoId;
    if (!videoId) throw new JobRequestError("відео ще не на каналі — вмикати монетизацію нема на чому", 409);

    const at = on ? Date.now() : undefined;
    this.jobs.patchState(job.id, { publishMonetize: on, publishMonetizedAt: at });
    const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
    this.steps.setArtifacts(job.id, "publish", {
      ...artifacts,
      card: this.cards.of(job, this.jobs.state(job.id)),
      monetize: PublishStep.monetization(videoId, on, at ?? null),
    });
    this.journal.log(job.id, "publish", on ? "монетизацію в Studio ввімкнено" : "це відео — без монетизації");
    this.journal.stateChanged(job.id);
  }

  /** Сам тест запускають у Studio: тут «запустив», «уже скінчився» і скинути. */
  async abTest(jobId: string, body: AbTestInput): Promise<void> {
    this.known(jobId);
    const videoId = this.jobs.state(jobId).publishVideoId;
    if (!videoId) throw new JobRequestError("відео ще не на каналі — тестувати нічого", 409);

    switch (body.action) {
      case "launch":
        this.abTests.launch(videoId);
        break;
      case "settle":
        await this.abTests.settleNow(videoId, AbortSignal.timeout(AB_SETTLE_TIMEOUT_MS));
        break;
      case "reset":
        this.abTests.reset(videoId);
        break;
      case "retitle":
        this.abTests.retitle(videoId, body.titles);
        break;
      case "swap":
        this.abTests.swap(videoId, body.from, body.to);
        break;
      default:
        throw new JobRequestError("дія: launch, settle, reset, retitle або swap");
    }
    this.journal.stateChanged(jobId);
  }

  /** B і C міняються місцями до вивантаження — картинка разом зі своєю назвою. */
  private static swapVariants({ state, card, patch }: CardContext, variant: number | undefined): void {
    if (state.publishVideoId) throw new JobRequestError("відео вже на каналі — набір правиться в блоці A/B-тесту", 409);
    const test = state.thumbTest ?? [];
    if (typeof variant !== "number" || !Number.isInteger(variant) || variant < 1 || variant >= test.length) {
      throw new JobRequestError("немає такого варіанта в тесті");
    }
    const titles = test.map((_, i) => card.titleTest[i] ?? "");
    patch.thumbTest = AbTestRules.swapped(test, variant - 1, variant);
    patch.publishTitleTest = AbTestRules.swapped(titles, variant - 1, variant);
  }

  /**
   * Варіант тесту стає головним цілим — картинка й назва, а колишні A — на
   * його місце. Назва «як у A» лишається: своєї назви у варіанта немає.
   */
  private async promote({ job, step, state, card, patch }: CardContext, variant: number | undefined): Promise<void> {
    if (state.publishVideoId) throw new JobRequestError("відео вже на каналі — головну міняють до публікації", 409);
    if (step.status === "running" || this.steps.get(job.id, "thumb")?.status === "running") {
      throw new JobRequestError("мініатюра чи публікація саме працює — дочекайтесь", 409);
    }
    const test = state.thumbTest ?? [];
    if (typeof variant !== "number" || !Number.isInteger(variant) || variant < 0 || variant >= test.length) {
      throw new JobRequestError("немає такого варіанта в тесті");
    }

    try {
      const outDir = ThumbFiles.paths(this.apps.ofJob(job), this.naming.ensureSlug(job)).outDir;
      Object.assign(patch, await this.files.swapWithMain(outDir, state, test[variant]!));
    } catch (error) {
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    }

    const own = (card.titleTest[variant] ?? "").trim();
    if (own) {
      patch.publishTitle = own;
      patch.publishTitleTest = card.titleTest.map((t, i) => (i === variant ? card.title : t));
    }
  }

  private async suggest({ job, state, card, patch }: CardContext, action: "describe" | "retitle"): Promise<void> {
    // Джерела старих задач лежать у файлі сценарію чи збереженому ручному тексті.
    if (!state.scriptSources?.length) {
      const found = await this.sections.sources(job, state);
      if (found.length) {
        patch.scriptSources = found;
        state.scriptSources = found;
      }
    }
    PublishActionsService.needsNarration(state);

    try {
      const ideas = await this.suggester.suggest(this.modelCall(job), { job, state, card });
      patch.publishTitleIdeas = ideas.titles;
      // Назви B і C — з тих самих ідей, поки людина їх не вписала, і лише під наявні картинки тесту.
      patch.publishTitleTest = CardRules.titleTestFromIdeas(card, ideas.titles, (state.thumbTest ?? []).length);
      if (action === "describe") {
        // Варіанти — лише разом з описом, складеним із першого з них: без опису вибирати нема куди.
        if (ideas.description) {
          patch.publishDescription = ideas.description;
          patch.publishHookIdeas = ideas.hooks;
          patch.publishHookSeen = ideas.hooks;
        }
        if (ideas.tags.length) patch.publishTags = ideas.tags;
      }
    } catch (error) {
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    }
  }

  /**
   * Ще п'ять перших рядків, коли жоден не підійшов: без уже показаних і з
   * уточненням людини. Опис не міняється — новий рядок обирає людина.
   */
  private async rehook({ job, state, card, patch }: CardContext, note: unknown): Promise<void> {
    PublishActionsService.needsNarration(state);
    const top = Description.hookOf(card.description);
    const avoid = [...new Set([...(state.publishHookSeen ?? state.publishHookIdeas ?? []), ...(top ? [top] : [])])];
    const ask = { avoid, note: typeof note === "string" ? note.trim().slice(0, HOOK_NOTE_MAX) : "" };

    let hooks: string[];
    try {
      hooks = await this.suggester.hooks(this.modelCall(job), { job, state, card }, ask);
    } catch (error) {
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    }
    if (!hooks.length) throw new JobRequestError("нових варіантів модель не дала — лише повтори показаних", 502);

    patch.publishHookIdeas = hooks;
    patch.publishHookSeen = [...avoid, ...hooks].slice(-HOOK_SEEN_MAX);
  }

  /**
   * Назва в картці — це й назва задачі. Робоча назва з форми створення живе,
   * поки її не правили тут; далі шапка задачі, список і календар показують ту,
   * що поїде (чи вже поїхала) на канал. Тека й композиція при цьому не
   * перейменовуються: slug сталий, на нього посилаються файли.
   */
  private followTitle(job: Job, title: string | undefined): void {
    const next = title?.trim();
    if (next && next !== job.title) this.jobs.patch(job.id, { title: next });
  }

  /** Опис пишеться по секціях начитки — до озвучки кликати модель нема з чим. */
  private static needsNarration(state: JobState): void {
    if (!state.timelineCsv && !state.acts?.length) {
      throw new JobRequestError("таймкодів ще немає — опис із розділами пишеться після кроку «Озвучка»", 409);
    }
  }

  private modelCall(job: Job) {
    return {
      jobId: job.id,
      key: "publish" as const,
      signal: AbortSignal.timeout(SUGGEST_TIMEOUT_MS),
      cost: (usd: number) => this.jobs.addCost(job.id, "publish", usd),
    };
  }

  /**
   * Канал задачі — саме його назву людина бачила над кнопкою; задача без каналу
   * прив'язується тут. Слід старого вивантаження не рахується, якщо відео з
   * каналу прибрали руками: тоді його забуваємо й вантажимо наново.
   */
  private async confirm(ctx: CardContext): Promise<void> {
    const { job, step, state, patch } = ctx;
    if (step.status === "running") throw new JobRequestError("крок саме працює", 409);
    if (!state.renderPath) throw new JobRequestError("немає готового відео — крок 6 не завершився");

    const channel = this.channels.channelOf(job.channel_id);
    if (!channel) throw new JobRequestError("канал не підключено", 409);
    if (channel.state !== "ok") throw new JobRequestError(PublishActionsService.unreachable(channel), 409);
    if (state.publishVideoId) await this.forgetIfGone(ctx, state.publishVideoId, channel.id);
    if (job.channel_id !== channel.id) this.jobs.patch(job.id, { channel_id: channel.id });
    patch.publishConfirmed = true;
  }

  /** Питаємо YouTube ключем власника: чужим заплановане виглядало б видаленим. */
  private async forgetIfGone(ctx: CardContext, videoId: string, channel: string): Promise<void> {
    let alive: boolean;
    try {
      alive = Boolean(await this.videos.status(videoId, channel));
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      throw new JobRequestError(`не вдалося перевірити, чи відео ще на каналі: ${why}`, 502);
    }
    if (alive) {
      throw new JobRequestError(
        `це відео вже на каналі (${ctx.state.publishUrl ?? videoId}) — видаліть його в Studio, щоб залити наново`,
        409,
      );
    }
    PublishActionsService.forget(ctx.patch);
    ctx.forgotten = true;
  }

  /** Спершу Google, потім база: відмова каналу не має лишити в нас дати, якої на каналі немає. */
  private async reschedule({ job, state, card, patch }: CardContext): Promise<void> {
    if (!state.publishVideoId) throw new JobRequestError("відео ще не на каналі — переносити нічого", 409);
    if (!card.publishAt) throw new JobRequestError("вкажіть новий час виходу");
    const channel = this.channels.channelOf(job.channel_id);
    if (!channel) throw new JobRequestError("канал не підключено", 409);
    try {
      const moved = await this.videos.reschedule(state.publishVideoId, card.publishAt, channel.id);
      patch.publishAt = moved.publishAt;
      patch.publishStatus = moved.privacyStatus;
    } catch (error) {
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    }
  }

  /**
   * Субтитри до вже викладеного відео — після перепідключення каналу чи
   * відмови Google. Невдача лягає в стан, як і на кроці: панель покаже причину.
   */
  private async captions({ job, state, card, patch }: CardContext): Promise<void> {
    const videoId = state.publishVideoId;
    if (!videoId) throw new JobRequestError("відео ще не на каналі — субтитри класти нікуди", 409);
    if (state.publishCaptions?.at) throw new JobRequestError("субтитри вже на YouTube — правте їх у Studio", 409);
    const channel = this.channels.channelOf(job.channel_id);
    if (!channel) throw new JobRequestError("канал не підключено", 409);
    if (channel.state !== "ok") throw new JobRequestError(PublishActionsService.unreachable(channel), 409);

    const prepared = await this.tracks.prepare(state, this.tracks.language(channel.id));
    if (!prepared.file) throw new JobRequestError(`субтитри не склались: ${prepared.problem ?? "невідомо чому"}`, 409);
    const done = await this.tracks.upload(prepared, videoId, channel, { jobId: job.id, note: card.title });
    patch.publishCaptions = done;
    this.journal.log(
      job.id,
      "publish",
      done.at ? `субтитри (${done.language}) на YouTube: реплік ${done.cues}` : `субтитри не лягли: ${done.problem}`,
      done.at ? "info" : "warn",
    );
  }

  /**
   * Інший канал — поки відео не поїхало; разом із ним і пошта в описі. Аппа
   * їде слідом, лише поки у відео ще нема жодного файла.
   */
  private moveToChannel({ job, step, state, card, patch }: CardContext, channelId: string | undefined): void {
    if (state.publishVideoId) throw new JobRequestError("відео вже на каналі — перевести його на інший не можна", 409);
    if (step.status === "running") throw new JobRequestError("відео саме вантажиться — канал уже не змінити", 409);
    const target = this.channels.find(channelId);
    if (!target) throw new JobRequestError("такого каналу немає серед підключених");

    patch.publishDescription = Description.swapContact(card.description, target.contactEmail);
    const untouched = state.videoNo === undefined && !state.scriptPath && !state.thumbPath;
    const targetApp = target.app ? appRel(target.app) : null;
    if (untouched && targetApp && targetApp !== job.video_app) {
      this.jobs.patch(job.id, { channel_id: target.id, video_app: targetApp });
    } else {
      this.jobs.patch(job.id, { channel_id: target.id });
    }
  }

  /** Панель малює артефакти кроку, а не стан; задачу перечитуємо — канал міг щойно змінитись. */
  private refreshArtifacts({ job, step, forgotten }: CardContext, action: PublishAction): void {
    const fresh = this.jobs.state(job.id);
    const card = this.cards.of(this.jobs.get(job.id) ?? job, fresh);
    const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
    if (action === "again" || forgotten) for (const key of PUBLISHED_FIELDS) delete artifacts[key];
    if (action === "reschedule") artifacts.scheduledAt = fresh.publishAt ?? null;
    if (action === "captions") artifacts.captions = fresh.publishCaptions ?? null;
    this.steps.setArtifacts(job.id, "publish", {
      ...artifacts,
      card,
      titleIdeas: fresh.publishTitleIdeas ?? [],
      hookIdeas: fresh.publishHookIdeas ?? [],
      problems: CardRules.problems(card),
    });
  }

  private known(jobId: string): Job {
    const job = this.jobs.get(jobId);
    if (!job) throw new JobRequestError("немає такої задачі", 404);
    return job;
  }

  /** Слід стирається повністю: інакше `isDone` вважав би крок зробленим. */
  private static forget(patch: JobState): void {
    Object.assign(patch, {
      publishVideoId: undefined,
      publishUrl: undefined,
      publishedAt: undefined,
      publishStatus: undefined,
      publishThumbOk: undefined,
      publishCaptions: undefined,
      publishMonetizedAt: undefined,
      publishConfirmed: false,
    });
  }

  private static unreachable(channel: YouTubeChannel): string {
    return channel.state === "off"
      ? `«${channel.title}» від'єднано — підключіть канал знову в налаштуваннях`
      : `«${channel.title}»: ${channel.problem ?? "згода не діє"}`;
  }
}
