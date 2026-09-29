import { Injectable } from "@nestjs/common";
import {
  ThumbTemplateText,
  type ImageLab,
  type ImageModel,
  type ImageModels,
  type ImageShot,
  type ThumbLibraryPlan,
  type ThumbValues,
} from "@ycb/contracts";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ProviderKeyStore } from "../../assistant/public-api";
import { SettingsService } from "../../settings/public-api";
import { Bench } from "../domain/bench";
import { ModelFavorites } from "../domain/model-favorites";
import type { Pixels } from "../domain/image-size";
import type { CatalogModel } from "../infrastructure/openrouter/image-catalog.parser";
import { OpenRouterImagesClient } from "../infrastructure/openrouter/openrouter-images.client";
import { AssetLibraryService, type ThumbLibraryRefs, type ThumbPlan } from "./asset-library.service";
import { ImageRequest, type ImageOptions, type ImageParams } from "./image-request";

export type ImageLabInput = {
  model?: string;
  prompt?: string;
  count?: number;
  params?: Record<string, unknown>;
  /** Шляхи картинок-референсів: еталони з `thumb-refs` або кадри самої пісочниці. */
  refs?: unknown;
  /** Постачальник → його власні параметри (`provider.options`). */
  options?: unknown;
  /** Значення змінних шаблону (`{{scenario}}`…) — з обраної в пісочниці задачі. */
  values?: unknown;
  /** Назва задачі, з якої ці значення, — для сайдкара. */
  from?: unknown;
  /** `false` — без файлів бібліотеки; інакше вони йдуть, як на кроці мініатюри. */
  library?: unknown;
};

/** Що піде з бібліотеки — питають до прогону; `refs` — скільки своїх референсів. */
export type ImageLabLibraryInput = Pick<ImageLabInput, "model" | "prompt" | "values"> & { refs?: unknown };

type Run = {
  model: string;
  /** Промпт, як його написано, — зі змінними; так він і лягає в сайдкар. */
  prompt: string;
  /** Той самий промпт із підставленими значеннями — його бачить модель. */
  sent: string;
  from: string | null;
  /** Значення змінних — з них і з промпту шукаються назви файлів бібліотеки. */
  values: ThumbValues;
  library: boolean;
  params: ImageParams;
  refs: string[];
  options: ImageOptions;
  target: Pixels | null;
};

/** Каталог міняється раз на кілька днів — година в пам'яті нікого не підведе. */
const CATALOG_TTL_MS = 60 * 60 * 1000;
const MAX_COUNT = 8;
/** Стеля Image API на референси в одному запиті. */
const MAX_REFS = 16;
const GALLERY_LIMIT = 120;

/**
 * Пісочниця моделей картинок OpenRouter.
 *
 * Тут порівнюють моделі на тих самих промптах і складають шаблони кроку
 * мініатюри. Промпт може нести змінні шаблону — тоді їхні значення приходять
 * з обраної задачі, а модель бачить промпт уже з ними. Кожен кадр — платний
 * запит, тож серія йде по одному кадру, а ціна прогону видна одразу.
 * Зупинка обриває й поточний запит: OpenRouter не бере грошей за картинку,
 * якої не віддав.
 */
@Injectable()
export class ImageLabService {
  static readonly OUT_DIR = ImageRequest.LAB_DIR;

  private readonly bench = new Bench();
  private catalog: { models: CatalogModel[]; fetchedAt: number | null; error: string | null } = {
    models: [],
    fetchedAt: null,
    error: null,
  };
  private loading: Promise<void> | null = null;
  private run: { model: string | null; count: number; shots: ImageShot[]; spent: number } = {
    model: null,
    count: 0,
    shots: [],
    spent: 0,
  };

  constructor(
    private readonly client: OpenRouterImagesClient,
    private readonly keys: ProviderKeyStore,
    private readonly settings: SettingsService,
    private readonly assets: AssetLibraryService,
  ) {}

  async models(force = false): Promise<ImageModels> {
    const stale = !this.catalog.fetchedAt || Date.now() - this.catalog.fetchedAt > CATALOG_TTL_MS;
    if (force || stale) await this.refresh();

    const favorites = this.favorites();
    const models: ImageModel[] = ModelFavorites.order(this.catalog.models, favorites).map((m) => ({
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

  /** Зірочку ставлять і моделі, якої вже немає в каталозі, — вона просто не покажеться. */
  setFavorite(id: string, on: boolean): string[] {
    const next = ModelFavorites.toggle(this.favorites(), id, on);
    this.settings.set(ModelFavorites.IMAGES, ModelFavorites.serialize(next));
    return next;
  }

  status(): ImageLab {
    return { ...this.bench.core(), ...this.run, shots: [...this.run.shots] };
  }

  start(input: ImageLabInput): ImageLab {
    if (this.bench.running) throw new Error("прогін уже йде");
    const key = this.keys.get("openrouter");
    if (!key) throw new Error("немає ключа OpenRouter — додайте його в налаштуваннях");

    const model = (input.model ?? "").trim();
    if (!model) throw new Error("не вибрано модель");
    const prompt = (input.prompt ?? "").trim();
    if (!prompt) throw new Error("порожній промпт — моделі нема що малювати");
    const sent = ImageLabService.rendered(prompt, input.values);
    const values = ImageLabService.values(input.values);

    const count = Math.min(Math.max(Math.round(Number(input.count) || 1), 1), MAX_COUNT);
    const { params, target } = ImageRequest.sized(ImageRequest.clean(input.params));
    const refs = ImageRequest.refs(input.refs);
    this.checkRefs(model, refs.length);
    const options = ImageRequest.options(input.options);
    const from = typeof input.from === "string" && input.from.trim() ? input.from.trim() : null;

    this.run = { model, count, shots: [], spent: 0 };
    const signal = this.bench.begin({ done: 0, total: count, message: "чекаю першу картинку" });
    const library = input.library !== false;
    void this.execute(key, { model, prompt, sent, from, values, library, params, refs, options, target }, count, signal);
    return this.status();
  }

  /**
   * Що з бібліотеки піде з цим промптом — ще до прогону, щоб було видно, чи
   * логотипи справді поїдуть, а не намалює їх модель з пам'яті.
   */
  async libraryPreview(input: ImageLabLibraryInput): Promise<ThumbLibraryPlan> {
    const model = (input.model ?? "").trim();
    const prompt = (input.prompt ?? "").trim();
    if (!model || !prompt) return { files: [], found: 0 };
    const values = ImageLabService.values(input.values);
    const own = Math.max(0, Math.round(Number(input.refs) || 0));
    const plan = await this.libraryPlan(prompt, values);
    const room = (await this.refCap(model)) - own;
    return {
      files: AssetLibraryService.fit(plan, room).sets.flatMap((set) =>
        set.files.map((pick) => ({ set: set.name, label: pick.label, path: pick.file.path })),
      ),
      found: plan.found,
    };
  }

  /**
   * Скільки референсів модель бере за раз: межа з каталогу, а де її не
   * названо — стеля API. Моделі в каталозі немає (не прийшов) — теж стеля:
   * справжню межу, якщо що, назве OpenRouter.
   */
  async refCap(model: string): Promise<number> {
    const found = (await this.models().catch(() => null))?.models.find((m) => m.id === model);
    if (!found) return MAX_REFS;
    const spec = found.params.input_references;
    if (spec?.kind === "range") return Math.min(spec.max ?? MAX_REFS, MAX_REFS);
    return found.inputModalities.includes("image") ? MAX_REFS : 0;
  }

  cancel(): ImageLab {
    this.bench.cancel();
    return this.status();
  }

  /** Усі збережені кадри, новіші першими; `model` — лише цієї моделі. */
  async gallery(model?: string): Promise<ImageShot[]> {
    let dirs: string[];
    try {
      dirs = await readdir(ImageLabService.OUT_DIR);
    } catch {
      return [];
    }
    if (model) dirs = dirs.filter((d) => d === ImageRequest.folder(model));

    const shots: ImageShot[] = [];
    for (const dir of dirs) {
      const full = path.join(ImageLabService.OUT_DIR, dir);
      const names = await readdir(full).catch(() => [] as string[]);
      for (const name of names.filter((n) => n.endsWith(".json"))) {
        const shot = await readFile(path.join(full, name), "utf8")
          .then((raw) => JSON.parse(raw) as ImageShot)
          .catch(() => null);
        if (!shot?.path) continue;
        // Сайдкари, записані до того, як розмір почали міряти, — міряємо тепер.
        if (!shot.width) Object.assign(shot, await ImageRequest.measure(shot.path));
        shots.push(shot);
      }
    }
    return shots.sort((a, b) => b.createdAt - a.createdAt).slice(0, GALLERY_LIMIT);
  }

  /**
   * Промпт зі змінними — лише разом зі значеннями: без них модель отримала б
   * дірки на місці сценарію й малювала б навмання за чужі гроші.
   */
  private static rendered(prompt: string, raw: unknown): string {
    const used = ThumbTemplateText.used(prompt);
    if (!used.length) return prompt;
    const unknown = ThumbTemplateText.unknown(prompt);
    if (unknown.length) throw new Error(`невідомі змінні: ${unknown.map((n) => `{{${n}}}`).join(", ")}`);
    if (!raw || typeof raw !== "object") throw new Error("промпт зі змінними — виберіть задачу, з якої їх узяти");
    return ThumbTemplateText.render(prompt, ImageLabService.values(raw)).text;
  }

  private static values(raw: unknown): ThumbValues {
    const values: ThumbValues = {};
    if (!raw || typeof raw !== "object") return values;
    for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof value === "string") values[name as keyof ThumbValues] = value;
    }
    return values;
  }

  /** Як на кроці мініатюри: назви шукаються в текстах задачі й у промпті з підставленими змінними. */
  private libraryPlan(prompt: string, values: ThumbValues): Promise<ThumbPlan> {
    const sent = ThumbTemplateText.render(prompt, values).text;
    return this.assets.thumbPlan(
      AssetLibraryService.thumbSources(
        { title: values.title ?? "", description: values.description ?? "", script: values.scenario ?? "" },
        sent,
      ),
    );
  }

  /** Файли бібліотеки для прогону — після своїх референсів, скільки влізе в ліміт моделі. */
  private async library(run: Run, signal: AbortSignal): Promise<ThumbLibraryRefs> {
    const none = { refs: [], labels: [], note: "" };
    if (!run.library) return none;
    let plan: ThumbPlan;
    try {
      plan = await this.libraryPlan(run.prompt, run.values);
    } catch (error) {
      this.bench.log(`бібліотека не прочиталась: ${error instanceof Error ? error.message : String(error)}`, "warn");
      return none;
    }
    if (plan.found === 0) {
      this.bench.log("бібліотека: нічого не знайшлось");
      return none;
    }
    const cap = await this.refCap(run.model);
    const room = cap - run.refs.length;
    if (room <= 0) {
      this.bench.log(`модель бере не більше ${cap} референсів — файли бібліотеки не йдуть (знайдено ${plan.found})`, "warn");
      return none;
    }
    const lib = await this.assets.thumbRefs(AssetLibraryService.fit(plan, room), run.refs.length, signal, (m) =>
      this.bench.log(m, "warn"),
    );
    if (lib.labels.length < plan.found) {
      this.bench.log(`у ліміт моделі не влізло ${plan.found - lib.labels.length} з ${plan.found} файлів бібліотеки`, "warn");
    }
    if (lib.labels.length) this.bench.log(`бібліотека → референси: ${lib.labels.join(", ")}`);
    return lib;
  }

  private async execute(key: string, run: Run, count: number, signal: AbortSignal): Promise<void> {
    const dir = path.join(ImageLabService.OUT_DIR, ImageRequest.folder(run.model));
    try {
      await mkdir(dir, { recursive: true });
      const lib = await this.library(run, signal);
      const all = [...run.refs, ...lib.refs];
      const prompt = run.sent + lib.note;
      const references = await Promise.all(all.map((ref) => ImageRequest.inline(ref, signal)));
      // Що саме пішло моделі — у журнал: інакше «модель проігнорувала картинки» й
      // «картинок не було» виглядають однаково.
      if (all.length) {
        this.bench.log(`референси: ${all.map((ref, i) => `${i + 1}) ${path.basename(ref)}`).join(", ")}`);
      }
      if (run.sent !== run.prompt) {
        this.bench.log(`змінні з задачі «${run.from ?? "?"}» — промпт ${run.sent.length} знаків`);
      }

      for (let i = 0; i < count && !signal.aborted; i++) {
        const began = Date.now();
        const { images, cost, dropped } = await this.client.generate(
          key,
          { model: run.model, prompt, params: run.params, references, options: run.options },
          signal,
        );
        if (cost !== null) this.run.spent += cost;
        if (dropped.length) {
          // Наступні кадри одразу без них, а сайдкар — чесний: що пішло, те й записано.
          run.params = Object.fromEntries(Object.entries(run.params).filter(([name]) => !dropped.includes(name)));
          this.bench.log(`модель не бере ${dropped.join(", ")} — малюю без цього, розмір підганяю сам`, "warn");
        }

        const sizes: string[] = [];
        for (const [j, image] of images.entries()) {
          const stamp = `${began}_${i}${images.length > 1 ? `_${j}` : ""}`;
          const saved = await ImageRequest.save(dir, stamp, image, run.target);
          const shot: ImageShot = {
            path: saved.file,
            model: run.model,
            prompt: run.prompt,
            params: run.params,
            ...(Object.keys(run.options).length ? { options: run.options } : {}),
            ...(run.refs.length ? { refs: run.refs } : {}),
            ...(lib.labels.length ? { library: lib.labels } : {}),
            ...(run.from && run.sent !== run.prompt ? { from: run.from } : {}),
            // Ціна — за запит, а не за кожну з картинок у ньому.
            cost: j === 0 ? cost : null,
            createdAt: Date.now(),
            ...saved.size,
          };
          await writeFile(path.join(dir, `${stamp}.json`), `${JSON.stringify(shot, null, 2)}\n`, "utf8");
          this.run.shots.push(shot);
          const note = ImageRequest.sizeNote(saved);
          if (note) sizes.push(note);
        }

        const took = ((Date.now() - began) / 1000).toFixed(1);
        const price = cost !== null ? ` · $${ImageRequest.usd(cost)}` : "";
        this.bench.log(`кадр ${i + 1}: ${took} с${price}${sizes.length ? ` · ${sizes.join(", ")}` : ""}`);
        this.bench.progress({ done: i + 1, total: count, message: i + 1 < count ? "малюю далі" : "готово" });
      }
    } catch (error) {
      // Зупинку людина бачила сама — червоний рядок поверх був би неправдою.
      if (!signal.aborted) this.bench.fail(error);
    } finally {
      this.bench.end();
    }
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

  /**
   * Межі референсів — з каталогу. Модель, що лише розкладає чи править
   * картинку, без референса відповідає 400, тож краще сказати одразу. Моделі,
   * якої каталог ще не знає, не перевіряємо — хай скаже OpenRouter.
   */
  private checkRefs(model: string, count: number): void {
    const spec = this.catalog.models.find((m) => m.id === model)?.params.input_references;
    if (spec?.kind !== "range") return;
    if (spec.min !== null && count < spec.min) {
      throw new Error(`модель малює лише з референсом — додайте щонайменше ${spec.min}`);
    }
    if (spec.max !== null && count > spec.max) {
      throw new Error(spec.max === 0 ? "модель не бере референсів" : `модель бере не більше ${spec.max} референсів`);
    }
  }

  private favorites(): string[] {
    return ModelFavorites.parse(this.settings.get(ModelFavorites.IMAGES));
  }
}
