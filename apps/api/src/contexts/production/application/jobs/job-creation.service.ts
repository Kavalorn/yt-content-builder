import { Injectable } from "@nestjs/common";
import { appRel, config, STEP_KEYS, type StepMode } from "../../../../platform/config";
import { MusicPoolService, ThumbTemplateService } from "../../../library/public-api";
import { ChannelCatalog } from "../../../publishing/public-api";
import type { Job, MusicMode, ScriptMode, ThumbMode } from "../../domain/job";
import { References } from "../../domain/refs";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { ChannelApps } from "../channel-apps.service";
import { ProfileChoices } from "../profiles/profile-choices.service";
import { JobQueue } from "../queue/job-queue.service";
import { JobRequestError } from "./job-request.error";

const MIN_TARGET_SEC = 30;

export type NewJobInput = {
  title?: string;
  description?: string;
  targetSec?: number;
  voice?: string;
  musicMode?: MusicMode;
  musicTrack?: string | null;
  musicTracks?: string[];
  musicDurationSec?: number | null;
  refs?: string[];
  scriptMode?: ScriptMode;
  scriptText?: string;
  thumbMode?: ThumbMode;
  /**
   * Шаблон мініатюри (id). Не передано — шаблон за замовчуванням; `null` чи
   * порожньо — без свого: крок візьме той, що буде за замовчуванням тоді.
   */
  thumbTemplate?: string | null;
  modes?: Record<string, StepMode>;
  profiles?: unknown;
  /** Людина бачила ціну платної моделі й погодилась. */
  confirmPaid?: boolean;
  /** Без нього — для обраного каналу. */
  channel?: string | null;
};

/**
 * Нова задача — і одразу в чергу. Канал і його тека фіксуються в мить
 * створення: сцени й рендер ляжуть саме туди, хай канал потім і переїде.
 */
@Injectable()
export class JobCreationService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly channels: ChannelCatalog,
    private readonly apps: VideoAppDirectory,
    private readonly channelApps: ChannelApps,
    private readonly profiles: ProfileChoices,
    private readonly musicPool: MusicPoolService,
    private readonly queue: JobQueue,
    private readonly templates: ThumbTemplateService,
  ) {}

  async create(input: NewJobInput): Promise<Job> {
    const title = input.title?.trim();
    if (!title) throw new JobRequestError("потрібна назва");

    const channel = await this.channelFor(input.channel);
    const targetSec = Number(input.targetSec);
    if (!Number.isFinite(targetSec) || targetSec < MIN_TARGET_SEC) {
      throw new JobRequestError(`тривалість має бути не менше ${MIN_TARGET_SEC} секунд`);
    }

    const profiles = await this.profiles.sanitize(input.profiles, { confirmPaid: input.confirmPaid === true });
    if (!profiles.ok) throw new JobRequestError(profiles.error, profiles.status);

    // Ручний режим — обіцянка дати текст: без нього крок став би на першій же секунді.
    const scriptMode: ScriptMode = input.scriptMode === "manual" ? "manual" : "write";
    const scriptText = (input.scriptText ?? "").trim();
    if (scriptMode === "manual" && !scriptText) throw new JobRequestError("у ручному режимі потрібен текст сценарію");

    // Одруківка в посиланні має спинити створення, а не тихо зникнути.
    const refs = References.parse(input.refs);
    if (!refs.ok) throw new JobRequestError(refs.error);

    // Пул звіряється з каталогом: шлях далі піде просто в ffmpeg.
    const pool = await this.musicPool.known(input.musicTracks ?? this.musicPool.pool());

    const thumbMode: ThumbMode = input.thumbMode === "manual" ? "manual" : "model";
    const thumbTemplate = thumbMode === "manual" ? null : this.thumbTemplate(input.thumbTemplate, channel?.id ?? null);

    const job = this.jobs.create({
      id: crypto.randomUUID(),
      title,
      description: (input.description ?? "").trim(),
      targetSec: Math.round(targetSec),
      voice: input.voice || config.tts.voice,
      musicMode: input.musicMode ?? "pick",
      musicTrack: input.musicTrack ?? null,
      musicPool: pool,
      musicDurationSec: input.musicDurationSec ?? null,
      refs: scriptMode === "manual" ? [] : refs.value,
      scriptMode,
      scriptText,
      // Мініатюру вручну обіцяти нема чим: файл приносять уже на кроці.
      thumbMode,
      modes: JobCreationService.modes(input.modes, scriptMode),
      profiles: profiles.value,
      channelId: channel?.id ?? null,
      videoApp: channel?.app ? appRel(channel.app) : null,
    });
    // Шаблон — у стан, до черги: крок мініатюри прочитає його, коли дійде.
    if (thumbTemplate) this.jobs.patchState(job.id, { thumbTemplate });
    this.queue.enqueue(job.id);
    return job;
  }

  /** Не передано — типовий каналу; порожньо — без свого; невідомий — відмова, а не тихий чужий. */
  private thumbTemplate(raw: string | null | undefined, channel: string | null): string | null {
    if (raw === undefined) return this.templates.defaultId(channel);
    if (!raw) return null;
    if (!this.templates.get(raw)) throw new JobRequestError("такого шаблону мініатюри немає — оновіть сторінку");
    return raw;
  }

  /**
   * Той канал, що бачила форма: між її відкриттям і кнопкою людина могла
   * перемкнутись у сусідній вкладці. Каналу без теки вона заводиться тут же —
   * чужої він не візьме.
   */
  private async channelFor(id: string | null | undefined) {
    const found = id ? this.channels.find(id) : (await this.channels.status()).channel;
    if (id && !found) throw new JobRequestError("такого каналу немає серед підключених");
    if (!found) return null;
    const channel = found.app ? found : this.withApp(found.id, found.title);
    const problem = channel.app ? this.apps.problem(channel.app) : null;
    if (problem) throw new JobRequestError(`тека каналу «${channel.title}»: ${problem}`, 409);
    return channel;
  }

  private withApp(channelId: string, title: string) {
    try {
      this.channelApps.ensure(channelId);
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      throw new JobRequestError(`теку каналу «${title}» не заведено: ${why}`, 409);
    }
    return this.channels.find(channelId)!;
  }

  /** Ручний текст уже погоджений тим, хто його вставив: пауза «подивіться» показала б людині її ж абзаци. */
  private static modes(wanted: Record<string, StepMode> | undefined, scriptMode: ScriptMode) {
    const modes = { ...config.defaultStepModes };
    for (const key of STEP_KEYS) {
      const mode = wanted?.[key];
      if (mode === "auto" || mode === "confirm") modes[key] = mode;
    }
    if (scriptMode === "manual") modes.script = "auto";
    return modes;
  }
}
