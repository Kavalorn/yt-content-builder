import { Injectable } from "@nestjs/common";
import {
  VoicePricing,
  type VoiceLab,
  type VoiceModel,
  type VoiceModels,
  type VoiceSample,
  type VoiceTake,
} from "@ycb/contracts";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { ttsProject } from "../../../platform/config";
import { probeDuration } from "../../../platform/ffmpeg";
import { ProviderKeyStore } from "../../assistant/public-api";
import { SettingsService } from "../../settings/public-api";
import { Bench } from "../domain/bench";
import { ModelFavorites } from "../domain/model-favorites";
import { SpeechAudio, type SpeechFormat } from "../domain/speech-audio";
import { WavHeader } from "../domain/wav-header";
import {
  OpenRouterSpeechClient,
  type SpeakRequest,
  type SpeakResult,
} from "../infrastructure/openrouter/openrouter-speech.client";
import type { CatalogVoiceModel } from "../infrastructure/openrouter/speech-catalog.parser";
import { VoiceSampleDirectory } from "../infrastructure/voice-samples/voice-sample.directory";
import { ImageRequest } from "./image-request";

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
 */
@Injectable()
export class VoiceLabService {
  /** Поруч з еталонними голосами, у даних озвучки: тека на модель усередині. */
  static readonly OUT_DIR = path.join(ttsProject.root, "output", "openrouter");

  private readonly bench = new Bench();
  private catalog: { models: CatalogVoiceModel[]; fetchedAt: number | null; error: string | null } = {
    models: [],
    fetchedAt: null,
    error: null,
  };
  private loading: Promise<void> | null = null;
  private run: { model: string | null; count: number; takes: VoiceTake[] } = { model: null, count: 0, takes: [] };

  constructor(
    private readonly client: OpenRouterSpeechClient,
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
    const spent = this.run.takes.reduce((sum, t) => sum + (t.cost ?? t.estimate ?? 0), 0);
    return { ...this.bench.core(), ...this.run, takes: [...this.run.takes], spent };
  }

  async start(input: VoiceLabInput): Promise<VoiceLab> {
    if (this.bench.running) throw new Error("прогін уже йде");
    const key = this.keys.get("openrouter");
    if (!key) throw new Error("немає ключа OpenRouter — додайте його в налаштуваннях");

    const model = (input.model ?? "").trim();
    if (!model) throw new Error("не вибрано модель");
    const text = typeof input.text === "string" ? input.text.trim() : "";
    if (!text) throw new Error("порожній текст — моделі нічого озвучувати");
    if (text.length > MAX_CHARS) throw new Error(`текст довший за ${MAX_CHARS} знаків — візьміть уривок`);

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
    const perChar = known ? (VoicePricing.perChar(known.providers)?.min ?? null) : null;

    this.run = { model, count, takes: [] };
    const signal = this.bench.begin({ done: 0, total: count, message: "чекаю перший запис" });
    void this.execute(key, { model, text, voice, speed, clone, options, perChar }, count, signal);
    return this.status();
  }

  cancel(): VoiceLab {
    this.bench.cancel();
    return this.status();
  }

  /** Усі збережені записи, новіші першими; `model` — лише цієї моделі. */
  async gallery(model?: string): Promise<VoiceTake[]> {
    let dirs: string[];
    try {
      dirs = await readdir(VoiceLabService.OUT_DIR);
    } catch {
      return [];
    }
    if (model) dirs = dirs.filter((d) => d === SpeechAudio.folder(model));

    const takes: VoiceTake[] = [];
    for (const dir of dirs) {
      const full = path.join(VoiceLabService.OUT_DIR, dir);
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
        void this.settle(key, take, sidecar);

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
    // PCM без заголовка за байтами не впізнати — але якщо його й просили, це він.
    const format: SpeechFormat | null =
      SpeechAudio.format(result.contentType, result.bytes) ??
      (result.fellBack ? SpeechAudio.format("audio/pcm") : null);
    if (!format) throw new Error(`незнайомий формат звуку: ${result.contentType ?? "без Content-Type"}`);

    const bytes = format.pcm ? SpeechAudio.wav(result.bytes, format.pcm.rate, format.pcm.channels) : result.bytes;
    const file = path.join(dir, `${stamp}.${format.ext}`);
    await writeFile(file, bytes);

    const durationSec =
      format.ext === "wav"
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
   * дізнатись, скільки він коштував. Не дочекались — лишається оцінка.
   */
  private async settle(key: string, take: VoiceTake, sidecar: string): Promise<void> {
    if (!take.generationId) return;
    for (const wait of COST_WAITS_MS) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      const stats = await this.client.stats(key, take.generationId).catch(() => null);
      if (!stats) continue;
      take.cost = stats.cost;
      if (!take.provider && stats.provider) take.provider = stats.provider;
      await VoiceLabService.write(sidecar, take).catch(() => {});
      return;
    }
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
