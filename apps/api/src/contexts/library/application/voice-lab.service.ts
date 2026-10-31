import { Injectable } from "@nestjs/common";
import {
  LocalVoice,
  VoiceParts,
  VoicePricing,
  type VoiceLab,
  type VoiceModel,
  type VoiceModels,
  type VoiceSample,
  type VoiceTake,
} from "@ycb/contracts";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { config, ttsProject } from "../../../platform/config";
import { probeDuration } from "../../../platform/ffmpeg";
import { ProviderKeyStore } from "../../assistant/public-api";
import { SettingsService } from "../../settings/public-api";
import { Bench } from "../domain/bench";
import { ModelFavorites } from "../domain/model-favorites";
import { SpeechAudio } from "../domain/speech-audio";
import { WavHeader } from "../domain/wav-header";
import {
  OpenRouterSpeechClient,
  type GenerationStats,
  type SpeakRequest,
  type SpeakResult,
} from "../infrastructure/openrouter/openrouter-speech.client";
import type { CatalogVoiceModel } from "../infrastructure/openrouter/speech-catalog.parser";
import { VoiceSampleDirectory } from "../infrastructure/voice-samples/voice-sample.directory";
import { ImageRequest } from "./image-request";
import { LocalVoiceRunner } from "./local-voice.runner";
import { VoicePartsRunner } from "./voice-parts.runner";

export type VoiceLabInput = {
  model?: string;
  text?: unknown;
  /** Голос моделі; порожньо — її типовий. */
  voice?: unknown;
  speed?: unknown;
  count?: unknown;
  /** Еталонний голос каналу — ім'я його теки в даних озвучки. */
  clone?: unknown;
  /** Постачальник → його власні параметри (`provider.options`). */
  options?: unknown;
  /** По частинах: текст ділять рядки `<--->`, кожна частина — окремий запит, а запис — їхня склейка. */
  parts?: unknown;
};

/** «Новий дубль» однієї частини запису по частинах. */
export type VoicePartInput = { take?: unknown; part?: unknown };

/** З чого починається прогін по частинах — з поля сторінки чи з готового запису. */
type PartsStart = {
  model: string;
  text: string;
  voice: string | null;
  speed: number | null;
  clone: VoiceSample | null;
  options: Record<string, Record<string, unknown>>;
  redo: ReadonlySet<number>;
  /** Запис, який новий замінить, — коли переробляють його частину. */
  replaces: string | null;
};

type Run = Omit<SpeakRequest, "reference" | "input"> & {
  text: string;
  clone: VoiceSample | null;
  /** Найнижча ціна знака з каталогу — оцінка, поки OpenRouter не назвав справжню. */
  perChar: number | null;
};

/** Каталог міняється раз на кілька днів — година в пам'яті нікого не підведе. */
const CATALOG_TTL_MS = 60 * 60 * 1000;
const MAX_COUNT = 4;
/** Постачальники тримають кілька тисяч знаків за раз; довше — це вже не проба голосу. */
const MAX_CHARS = 10_000;
/** По частинах — до години звуку; межа на одну частину та сама, `MAX_CHARS`. */
const MAX_PARTS_CHARS = 60_000;
const GALLERY_LIMIT = 200;
/** Еталон їде в тілі запиту base64-ом: OpenRouter бере до 15 МіБ самого звуку. */
const MAX_REFERENCE_BYTES = 15 * 1024 * 1024;
const SPEED = { min: 0.25, max: 4 };
/** Статистика генерації з'являється за 10–15 секунд — питаємо до пів хвилини. */
const COST_WAITS_MS = [4_000, 4_000, 5_000, 6_000, 8_000];

/**
 * Пісочниця моделей мовлення OpenRouter.
 *
 * Тут слухають, як той самий текст звучить у різних моделей і голосів, — у
 * тому числі голосом каналу: моделі, що клонують голос, отримують еталонний
 * запис локальної озвучки. Кожен запис — платний запит, тож дублі йдуть по
 * одному, а зупинка обриває поточний. Відповідь OpenRouter — голі байти звуку
 * без ціни, тож запис лягає з оцінкою за каталогом, а справжня ціна
 * дописується в сайдкар, щойно OpenRouter її порахує.
 *
 * Довгий текст іде по частинах (`parts`): кожна — окремий запит із
 * перевіркою, запис — їхня склейка. Як саме — у `VoicePartsRunner`.
 *
 * Поруч із каталогом — локальна Qwen3-TTS (`LocalVoice.model`): безкоштовна,
 * на відеокарті, голосом каналу з «Голосів озвучки». Прогін той самий, тож
 * хмарний і локальний одночасно не йдуть.
 */
@Injectable()
export class VoiceLabService {
  /** Поруч з еталонними голосами, у даних озвучки: тека на модель усередині. */
  static readonly OUT_DIR = path.join(ttsProject.root, "output", "openrouter");
  /** Записи локальної Qwen3-TTS — окремо від OpenRouter, але в тій самій галереї. */
  static readonly LOCAL_DIR = path.join(ttsProject.root, "output", "lab");

  private readonly bench = new Bench();
  private catalog: { models: CatalogVoiceModel[]; fetchedAt: number | null; error: string | null } = {
    models: [],
    fetchedAt: null,
    error: null,
  };
  private loading: Promise<void> | null = null;
  private run: { model: string | null; count: number; takes: VoiceTake[] } = { model: null, count: 0, takes: [] };
  /** Оцінка запитів прогону по частинах, поки їхньої склейки ще немає серед записів. */
  private pending = 0;

  constructor(
    private readonly client: OpenRouterSpeechClient,
    private readonly parts: VoicePartsRunner,
    private readonly local: LocalVoiceRunner,
    private readonly samples: VoiceSampleDirectory,
    private readonly keys: ProviderKeyStore,
    private readonly settings: SettingsService,
  ) {}

  async models(force = false): Promise<VoiceModels> {
    const stale = !this.catalog.fetchedAt || Date.now() - this.catalog.fetchedAt > CATALOG_TTL_MS;
    if (force || stale) await this.refresh();

    const favorites = this.favorites();
    const models: VoiceModel[] = ModelFavorites.order(this.catalog.models, favorites).map((m) => ({
      ...m,
      favorite: favorites.includes(m.id),
    }));
    return {
      models,
      hasKey: Boolean(this.keys.get("openrouter")),
      fetchedAt: this.catalog.fetchedAt,
      error: this.catalog.error,
    };
  }

  setFavorite(id: string, on: boolean): string[] {
    const next = ModelFavorites.toggle(this.favorites(), id, on);
    this.settings.set(ModelFavorites.VOICES, ModelFavorites.serialize(next));
    return next;
  }

  voices(): Promise<VoiceSample[]> {
    return this.samples.list();
  }

  status(): VoiceLab {
    // Справжня ціна доходить пізніше за запис — доти в сумі стоїть оцінка.
    const spent = this.run.takes.reduce((sum, t) => sum + (t.cost ?? t.estimate ?? 0), this.pending);
    return { ...this.bench.core(), ...this.run, takes: [...this.run.takes], spent };
  }

  async start(input: VoiceLabInput): Promise<VoiceLab> {
    if (this.bench.running) throw new Error("прогін уже йде");
    const model = (input.model ?? "").trim();
    if (!model) throw new Error("не вибрано модель");
    if (model === LocalVoice.model) return this.startLocal(input);

    const key = this.keys.get("openrouter");
    if (!key) throw new Error("немає ключа OpenRouter — додайте його в налаштуваннях");
    const text = typeof input.text === "string" ? input.text.trim() : "";
    if (!text) throw new Error("порожній текст — моделі нічого озвучувати");
    const parts = input.parts === true;
    if (!parts && text.length > MAX_CHARS) throw new Error(`текст довший за ${MAX_CHARS} знаків — візьміть уривок`);

    const voice = typeof input.voice === "string" && input.voice.trim() ? input.voice.trim() : null;
    const speed = VoiceLabService.speed(input.speed);
    const count = Math.min(Math.max(Math.round(Number(input.count) || 1), 1), MAX_COUNT);
    const options = ImageRequest.options(input.options);

    const known = this.catalog.models.find((m) => m.id === model);
    const clone =
      typeof input.clone === "string" && input.clone.trim() ? await this.samples.resolve(input.clone.trim()) : null;
    // Модель, якої каталог ще не знає, не перевіряємо — хай скаже OpenRouter.
    if (clone && known && !known.providers.some((p) => p.cloning)) {
      throw new Error("модель не клонує голос — приберіть еталон");
    }
    if (parts) {
      return this.startParts(key, { model, text, voice, speed, clone, options, redo: new Set(), replaces: null });
    }
    const perChar = known ? (VoicePricing.perChar(known.providers)?.min ?? null) : null;

    this.run = { model, count, takes: [] };
    this.pending = 0;
    const signal = this.bench.begin({ done: 0, total: count, message: "чекаю перший запис" });
    void this.execute(key, { model, text, voice, speed, clone, options, perChar }, count, signal);
    return this.status();
  }

  /**
   * Новий дубль однієї частини готового запису — з тими моделлю, голосом і
   * швидкістю, що в записі, а не з тими, що зараз на сторінці. Решта частин
   * береться з диска, склейка збирається наново й заміняє стару.
   */
  async redoPart(input: VoicePartInput): Promise<VoiceLab> {
    if (this.bench.running) throw new Error("прогін уже йде");
    const key = this.keys.get("openrouter");
    if (!key) throw new Error("немає ключа OpenRouter — додайте його в налаштуваннях");

    const file = typeof input.take === "string" ? path.resolve(input.take) : "";
    if (!VoiceLabService.inside(file)) throw new Error("це не запис пісочниці голосу");
    const take = await readFile(VoiceLabService.sidecarOf(file), "utf8")
      .then((raw) => JSON.parse(raw) as VoiceTake)
      .catch(() => null);
    if (!take?.parts?.length) throw new Error("це не запис по частинах");
    const n = Number(input.part);
    if (!Number.isInteger(n) || n < 1 || n > take.parts.length) {
      throw new Error(`у записі немає частини ${String(input.part)}`);
    }

    return this.startParts(key, {
      model: take.model,
      text: take.text,
      voice: take.voice,
      speed: take.speed ?? null,
      clone: take.clone ? await this.samples.resolve(take.clone) : null,
      options: take.options ?? {},
      redo: new Set([n]),
      replaces: file,
    });
  }

  cancel(): VoiceLab {
    this.bench.cancel();
    return this.status();
  }

  /** Усі збережені записи, новіші першими; `model` — лише цієї моделі. */
  async gallery(model?: string): Promise<VoiceTake[]> {
    const dirs = (await readdir(VoiceLabService.OUT_DIR).catch(() => [] as string[]))
      .filter((d) => !model || d === SpeechAudio.folder(model))
      .map((d) => path.join(VoiceLabService.OUT_DIR, d));
    if (!model || model === LocalVoice.model) dirs.push(VoiceLabService.LOCAL_DIR);

    const takes: VoiceTake[] = [];
    for (const full of dirs) {
      const names = await readdir(full).catch(() => [] as string[]);
      for (const name of names.filter((n) => n.endsWith(".json"))) {
        const take = await readFile(path.join(full, name), "utf8")
          .then((raw) => JSON.parse(raw) as VoiceTake)
          .catch(() => null);
        if (take?.path) takes.push(take);
      }
    }
    return takes.sort((a, b) => b.createdAt - a.createdAt).slice(0, GALLERY_LIMIT);
  }

  /**
   * Локальна Qwen3-TTS: голос — еталон із «Голосів озвучки», дублі — по черзі.
   * Зайнятий сервіс озвучки — відмова одразу: чекати черги до відеокарти
   * довелось би, може, годину, і кнопка «Зупинити» того очікування не перервала б.
   */
  private async startLocal(input: VoiceLabInput): Promise<VoiceLab> {
    const text = typeof input.text === "string" ? input.text.trim() : "";
    if (!text) throw new Error("порожній текст — моделі нічого озвучувати");
    if (text.length > LocalVoice.maxChars) {
      throw new Error(`текст довший за ${LocalVoice.maxChars} знаків — це понад годину звуку`);
    }
    const name = typeof input.clone === "string" ? input.clone.trim() : "";
    if (!name) throw new Error("не вибрано голос");
    const voice = await this.samples.resolve(name);
    const count = Math.min(Math.max(Math.round(Number(input.count) || 1), 1), LocalVoice.maxTakes);
    const busy = await this.local.busy();
    if (busy) throw new Error(`локальна озвучка зайнята (${busy}) — спробуйте, коли звільниться`);

    this.run = { model: LocalVoice.model, count, takes: [] };
    this.pending = 0;
    const signal = this.bench.begin({ done: 0, total: count, message: "чекаю відеокарту" });
    void this.executeLocal(text, voice, count, signal);
    return this.status();
  }

  private async executeLocal(text: string, voice: VoiceSample, count: number, signal: AbortSignal): Promise<void> {
    try {
      await mkdir(VoiceLabService.LOCAL_DIR, { recursive: true });
      const minutes = Math.max(1, Math.round((text.length * LocalVoice.genSecPerChar * count) / 60));
      this.bench.log(`${text.length} знаків · голос «${voice.name}» · ≈${minutes} хв на відеокарті`);

      for (let i = 0; i < count && !signal.aborted; i++) {
        const began = Date.now();
        const take = await this.local.take(
          { text, voice, out: path.join(VoiceLabService.LOCAL_DIR, `${began}_${i}.wav`), index: i, count },
          {
            signal,
            log: (message, level) => this.bench.log(message, level),
            progress: (progress) => this.bench.progress(progress),
          },
        );
        this.run.takes.push(take);

        const took = Math.round((Date.now() - began) / 1000);
        const length = take.durationSec !== null ? ` · ${take.durationSec.toFixed(1)} с звуку` : "";
        const flagged = take.problems ? ` · QC: ${take.problems.join("; ")}` : "";
        this.bench.log(`запис ${i + 1}: ${took} с${length}${flagged}`, take.problems ? "warn" : "info");
        this.bench.progress({ done: i + 1, total: count, message: i + 1 < count ? "записую далі" : "готово" });
      }
    } catch (error) {
      if (!signal.aborted) this.bench.fail(error);
    } finally {
      this.bench.end();
    }
  }

  private async startParts(key: string, p: PartsStart): Promise<VoiceLab> {
    const blocks = VoiceParts.blocks(p.text);
    if (!blocks.length) throw new Error("порожній текст — моделі нічого озвучувати");
    const chars = blocks.reduce((sum, b) => sum + b.length, 0);
    if (chars > MAX_PARTS_CHARS) {
      throw new Error(`текст довший за ${MAX_PARTS_CHARS} знаків — поділіть його на кілька записів`);
    }
    const long = blocks.findIndex((b) => b.length > MAX_CHARS);
    if (long !== -1) throw new Error(`частина ${long + 1} довша за ${MAX_CHARS} знаків — поставте в ній межу <--->`);

    const known = this.catalog.models.find((m) => m.id === p.model);
    const perChar = known ? (VoicePricing.perChar(known.providers)?.min ?? null) : null;
    // Темп моделі цим голосом — з її ж записів: від нього залежить, яка тривалість частини «нормальна».
    const pace = VoiceParts.pace(await this.gallery(p.model), {
      model: p.model,
      voice: p.voice,
      clone: p.clone?.name ?? null,
      speed: p.speed,
    });

    this.run = { model: p.model, count: 1, takes: [] };
    this.pending = 0;
    const signal = this.bench.begin({ done: 0, total: blocks.length + 1, message: `частина 1 з ${blocks.length}` });
    void this.executeParts(key, p, blocks, { perChar, charsPerSec: pace.charsPerSec, measured: pace.measured }, signal);
    return this.status();
  }

  private async executeParts(
    key: string,
    p: PartsStart,
    blocks: string[],
    rate: { perChar: number | null; charsPerSec: number; measured: boolean },
    signal: AbortSignal,
  ): Promise<void> {
    const dir = path.join(VoiceLabService.OUT_DIR, SpeechAudio.folder(p.model));
    try {
      await mkdir(dir, { recursive: true });
      const reference = p.clone ? await VoiceLabService.reference(p.clone) : null;
      const chars = blocks.reduce((sum, b) => sum + b.length, 0);
      this.bench.log(
        [
          p.redo.size ? `новий дубль частини ${[...p.redo].join(", ")}` : null,
          `${blocks.length} частин · ${chars} знаків`,
          p.voice ? `голос ${p.voice}` : "голос типовий",
          p.clone ? `клон «${p.clone.name}»${p.clone.text ? "" : " без тексту запису"}` : null,
          p.speed !== null ? `швидкість ${p.speed}` : null,
          `темп ${rate.charsPerSec.toFixed(1)} зн/с${rate.measured ? "" : " (записів ще немає — число каналу)"}`,
        ]
          .filter(Boolean)
          .join(" · "),
      );

      const { take, sidecar, generations } = await this.parts.run(
        {
          key,
          model: p.model,
          text: p.text,
          blocks,
          voice: p.voice,
          speed: p.speed,
          clone: p.clone,
          reference,
          options: p.options,
          perChar: rate.perChar,
          secPerChar: 1 / rate.charsPerSec,
          retries: config.tts.retries,
          redo: p.redo,
          dir,
          stamp: String(Date.now()),
        },
        {
          signal,
          log: (message, level) => this.bench.log(message, level),
          progress: (progress) => this.bench.progress(progress),
          spent: (estimate) => {
            this.pending += estimate;
          },
        },
      );
      this.pending = 0;
      this.run.takes.push(take);
      if (p.replaces && p.replaces !== take.path) await VoiceLabService.drop(p.replaces);
      void this.settle(key, take, sidecar, generations);

      const flagged = (take.parts ?? []).filter((part) => part.problems.length).map((part) => part.index);
      this.bench.log(
        `готово: ${blocks.length} частин, ${(take.durationSec ?? 0).toFixed(1)} с` +
          (flagged.length ? ` · із зауваженнями: ${flagged.join(", ")}` : ""),
        flagged.length ? "warn" : "info",
      );
      this.bench.progress({ done: blocks.length + 1, total: blocks.length + 1, message: "готово" });
    } catch (error) {
      if (!signal.aborted) this.bench.fail(error);
      this.bench.log("готові частини лишились на диску — «Озвучити» ще раз продовжить звідси", "warn");
    } finally {
      this.bench.end();
    }
  }

  /** Лише файл усередині записів пісочниці: шлях приходить запитом. */
  private static inside(file: string): boolean {
    const rel = path.relative(VoiceLabService.OUT_DIR, file);
    return Boolean(file) && !rel.startsWith("..") && !path.isAbsolute(rel) && /\.(mp3|wav|ogg|opus|aac|flac)$/i.test(file);
  }

  private static sidecarOf(file: string): string {
    return file.replace(/\.[^.\\/]+$/, ".json");
  }

  /** Стара склейка, яку замінив новий дубль частини: її звук і сайдкар. Частини лишаються. */
  private static async drop(file: string): Promise<void> {
    if (!VoiceLabService.inside(file)) return;
    await rm(file, { force: true });
    await rm(VoiceLabService.sidecarOf(file), { force: true });
  }

  /** Швидкість — лише множник у розумних межах; порожньо — не надсилати. */
  private static speed(raw: unknown): number | null {
    if (raw === undefined || raw === null || raw === "") return null;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < SPEED.min || value > SPEED.max) {
      throw new Error(`швидкість — від ${SPEED.min} до ${SPEED.max}`);
    }
    return value;
  }

  private async execute(key: string, run: Run, count: number, signal: AbortSignal): Promise<void> {
    const dir = path.join(VoiceLabService.OUT_DIR, SpeechAudio.folder(run.model));
    try {
      await mkdir(dir, { recursive: true });
      const reference = run.clone ? await VoiceLabService.reference(run.clone) : null;
      // Що саме пішло моделі — у журнал: «модель не взяла голос» і «голосу не було»
      // на слух не відрізнити.
      this.bench.log(
        [
          `${run.text.length} знаків`,
          run.voice ? `голос ${run.voice}` : "голос типовий",
          run.clone ? `клон «${run.clone.name}»${run.clone.text ? "" : " без тексту запису"}` : null,
          run.speed !== null ? `швидкість ${run.speed}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
      );

      for (let i = 0; i < count && !signal.aborted; i++) {
        const began = Date.now();
        const result = await this.client.speak(
          key,
          {
            model: run.model,
            input: run.text,
            voice: run.voice,
            speed: run.speed,
            reference,
            options: run.options,
          },
          signal,
        );
        if (result.fellBack && i === 0) this.bench.log("MP3 постачальник не віддає — пишу WAV", "warn");

        const { take, sidecar } = await this.save(dir, `${began}_${i}`, run, result);
        this.run.takes.push(take);
        void this.settle(key, take, sidecar, take.generationId ? [take.generationId] : []);

        const took = ((Date.now() - began) / 1000).toFixed(1);
        const length = take.durationSec !== null ? ` · ${take.durationSec.toFixed(1)} с звуку` : "";
        const price = take.estimate !== null ? ` · ≈$${ImageRequest.usd(take.estimate)}` : "";
        this.bench.log(`запис ${i + 1}: ${took} с${length}${price}${take.provider ? ` · ${take.provider}` : ""}`);
        this.bench.progress({ done: i + 1, total: count, message: i + 1 < count ? "записую далі" : "готово" });
      }
    } catch (error) {
      // Зупинку людина бачила сама — червоний рядок поверх був би неправдою.
      if (!signal.aborted) this.bench.fail(error);
    } finally {
      this.bench.end();
    }
  }

  /** Звук на диск і сайдкар поруч. Зупинка сюди не доходить: за запис уже заплачено. */
  private async save(
    dir: string,
    stamp: string,
    run: Run,
    result: SpeakResult,
  ): Promise<{ take: VoiceTake; sidecar: string }> {
    const { ext, bytes } = SpeechAudio.playable(result.contentType, result.bytes, result.fellBack);
    const file = path.join(dir, `${stamp}.${ext}`);
    await writeFile(file, bytes);

    const durationSec =
      ext === "wav"
        ? (WavHeader.parse(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), bytes.length)
            ?.durationSec ?? null)
        : await probeDuration(file);

    const take: VoiceTake = {
      path: file,
      model: run.model,
      text: run.text,
      voice: run.voice,
      ...(run.clone ? { clone: run.clone.name } : {}),
      ...(run.speed !== null ? { speed: run.speed } : {}),
      ...(Object.keys(run.options).length ? { options: run.options } : {}),
      ...(result.provider ? { provider: result.provider } : {}),
      durationSec,
      bytes: bytes.length,
      cost: null,
      estimate: run.perChar !== null ? run.perChar * run.text.length : null,
      ...(result.generationId ? { generationId: result.generationId } : {}),
      createdAt: Date.now(),
    };
    const sidecar = path.join(dir, `${stamp}.json`);
    await VoiceLabService.write(sidecar, take);
    return { take, sidecar };
  }

  /**
   * Справжня ціна — зі статистики генерації, що з'являється секунд за десять.
   * Запит безкоштовний і зупинкою не обривається: запис уже є, лишилось
   * дізнатись, скільки він коштував. У записі по частинах генерацій багато,
   * з переробками, — ціна їхня сума. Не дочекались хоч однієї — лишається оцінка.
   */
  private async settle(key: string, take: VoiceTake, sidecar: string, generations: string[]): Promise<void> {
    if (!generations.length) return;
    const stats = await Promise.all(generations.map((id) => this.stats(key, id)));
    if (stats.some((s) => s === null)) return;
    const known = stats as GenerationStats[];
    take.cost = known.every((s) => s.cost !== null) ? known.reduce((sum, s) => sum + s.cost!, 0) : null;
    if (!take.provider) {
      const provider = known.find((s) => s.provider)?.provider;
      if (provider) take.provider = provider;
    }
    await VoiceLabService.write(sidecar, take).catch(() => {});
  }

  private async stats(key: string, id: string): Promise<GenerationStats | null> {
    for (const wait of COST_WAITS_MS) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      const stats = await this.client.stats(key, id).catch(() => null);
      if (stats) return stats;
    }
    return null;
  }

  private static async write(file: string, take: VoiceTake): Promise<void> {
    await writeFile(file, `${JSON.stringify(take, null, 2)}\n`, "utf8");
  }

  /** Еталон → адреса `data:` для `input_references`. */
  private static async reference(sample: VoiceSample): Promise<SpeakRequest["reference"]> {
    const info = await stat(sample.path).catch(() => null);
    if (!info?.isFile()) throw new Error(`немає запису еталона «${sample.name}»`);
    if (info.size > MAX_REFERENCE_BYTES) throw new Error(`еталон «${sample.name}» важчий за 15 МБ`);
    const audio = `data:audio/wav;base64,${(await readFile(sample.path)).toString("base64")}`;
    return { audio, text: sample.text };
  }

  private async refresh(): Promise<void> {
    // Дві вкладки, що відкрились разом, чекають один запит, а не шлють два.
    this.loading ??= (async () => {
      try {
        const models = await this.client.catalog();
        this.catalog = { models, fetchedAt: Date.now(), error: models.length ? null : "каталог прийшов порожнім" };
      } catch (error) {
        // Старий список лишається: він кращий за порожній екран.
        this.catalog = { ...this.catalog, error: error instanceof Error ? error.message : String(error) };
      } finally {
        this.loading = null;
      }
    })();
    await this.loading;
  }

  private favorites(): string[] {
    return ModelFavorites.parse(this.settings.get(ModelFavorites.VOICES));
  }
}
