import { Injectable } from "@nestjs/common";
import { MUSIC_MODES } from "@ycb/contracts";
import { appRel, config, STEP_KEYS, type StepMode } from "../../../../platform/config";
import { DOCUMENT_MAX_CHARS } from "../../../../platform/documents/document-text";
import { MusicPoolService, ThumbTemplateService } from "../../../library/public-api";
import { ChannelCatalog } from "../../../publishing/public-api";
import type { Job, MusicMode, ScriptMode, ThumbMode } from "../../domain/job";
import { JobStart } from "../../domain/job-start";
import { References } from "../../domain/refs";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { ChannelApps } from "../channel-apps.service";
import { ProfileChoices } from "../profiles/profile-choices.service";
import { JobQueue } from "../queue/job-queue.service";
import { JobRequestError } from "./job-request.error";
import { ScheduledStarts } from "./scheduled-starts.service";

const MIN_TARGET_SEC = 30;

/** Текст звіту приходить таким, яким його дістав сервер, — з запасом на позначку обрізаного. */
const RESEARCH_MAX_CHARS = DOCUMENT_MAX_CHARS + 1_000;
const RESEARCH_NAME_MAX = 200;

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
  /**
   * Звіт дослідження — текст, який форма отримала з файлу (`POST /api/documents/text`).
   * Сценарій пишеться на його фактах. У ручному режимі не потрібен.
   */
  researchDoc?: { name?: unknown; text?: unknown } | null;
  thumbMode?: ThumbMode;
  /** `manual` — опис сцен дасть людина: крок «Сценарій сцен» чекатиме тексту, а не кликатиме модель. */
  storyboardMode?: "model" | "manual";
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
  /** Мілісекунди Unix: стати в чергу не одразу, а тоді. Без нього чи вже минуло — одразу. */
  startAt?: number | null;
};

/**
 * Нова задача — і одразу в чергу, або о призначеній годині. Канал і його тека
 * фіксуються в мить створення: сцени й рендер ляжуть саме туди, хай канал
 * потім і переїде.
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
    private readonly starts: ScheduledStarts,
  ) {}

  async create(input: NewJobInput): Promise<Job> {
    const title = input.title?.trim();
    if (!title) throw new JobRequestError("потрібна назва");

    const start = JobStart.parse(input.startAt, Date.now());
    if (!start.ok) throw new JobRequestError(start.error);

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

    // Звіт, як і джерела, — матеріал для моделі: ручному тексту він ні до чого.
    const researchDoc = scriptMode === "manual" ? null : JobCreationService.researchDoc(input.researchDoc);

    // Одруківка в посиланні має спинити створення, а не тихо зникнути.
    const refs = References.parse(input.refs);
    if (!refs.ok) throw new JobRequestError(refs.error);

    // Невідомий режим крок прочитав би як «згенерувати» — тобто як години GPU.
    const musicMode: MusicMode = input.musicMode ?? "pick";
    if (!MUSIC_MODES.includes(musicMode)) throw new JobRequestError(`невідомий режим музики «${String(musicMode)}»`);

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
      musicMode,
      musicTrack: input.musicTrack ?? null,
      musicPool: pool,
      musicDurationSec: input.musicDurationSec ?? null,
      refs: scriptMode === "manual" ? [] : refs.value,
      scriptMode,
      scriptText,
      researchDoc,
      // Мініатюру вручну обіцяти нема чим: файл приносять уже на кроці.
      thumbMode,
      modes: JobCreationService.modes(input.modes, scriptMode, musicMode),
      profiles: profiles.value,
      channelId: channel?.id ?? null,
      videoApp: channel?.app ? appRel(channel.app) : null,
    });
    // Шаблон — у стан, до черги: крок мініатюри прочитає його, коли дійде.
    if (thumbTemplate) this.jobs.patchState(job.id, { thumbTemplate });
    if (input.storyboardMode === "manual") this.jobs.patchState(job.id, { storyboardManual: true });
    if (start.value !== null) this.starts.schedule(job.id, start.value);
    else this.queue.enqueue(job.id);
    return job;
  }

  /** Без тексту звіту немає; задовгий — відмова, а не тихо обрізаний. */
  private static researchDoc(raw: NewJobInput["researchDoc"]): { name: string; text: string } | null {
    if (!raw || typeof raw !== "object") return null;
    const text = typeof raw.text === "string" ? raw.text.trim() : "";
    if (!text) return null;
    if (text.length > RESEARCH_MAX_CHARS) {
      throw new JobRequestError(`звіт дослідження задовгий: ${text.length} символів, межа — ${DOCUMENT_MAX_CHARS}`);
    }
    const name = typeof raw.name === "string" ? raw.name.trim().slice(0, RESEARCH_NAME_MAX) : "";
    return { name: name || "дослідження", text };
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

  /**
   * Ручний текст чекає «далі»: до озвучки його можна оцінити й виправити за
   * оцінкою. Раніше він ішов далі сам — пауза показала б людині її ж абзаци.
   */
  private static modes(wanted: Record<string, StepMode> | undefined, scriptMode: ScriptMode, musicMode: MusicMode) {
    const modes = { ...config.defaultStepModes };
    for (const key of STEP_KEYS) {
      const mode = wanted?.[key];
      if (mode === "auto" || mode === "confirm") modes[key] = mode;
    }
    if (scriptMode === "manual") modes.script = "confirm";
    // Без музики кроку нема що показати — підтверджувати порожнє лише зайва зупинка.
    if (musicMode === "none") modes.music = "auto";
    return modes;
  }
}
