import { Injectable } from "@nestjs/common";
import type { ImageLab, ImageModel, ImageModels, ImageShot } from "@ycb/contracts";
import { mkdir, open, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { defaultVideoApp, thumbRefsDir } from "../../../platform/config";
import { fitCover, shrinkToJpeg } from "../../../platform/ffmpeg";
import { ProviderKeyStore } from "../../assistant/public-api";
import { SettingsService } from "../../settings/public-api";
import { Bench } from "../domain/bench";
import { ImageFavorites } from "../domain/image-favorites";
import { ImageSize, type Pixels } from "../domain/image-size";
import type { CatalogModel } from "../infrastructure/openrouter/image-catalog.parser";
import { OpenRouterImagesClient } from "../infrastructure/openrouter/openrouter-images.client";

export type ImageLabInput = {
  model?: string;
  prompt?: string;
  count?: number;
  params?: Record<string, unknown>;
  /** Шляхи картинок-референсів: еталони з `thumb-refs` або кадри самої пісочниці. */
  refs?: unknown;
  /** Постачальник → його власні параметри (`provider.options`). */
  options?: unknown;
};

type Params = ImageShot["params"];
type Options = Record<string, Record<string, unknown>>;
type Run = { model: string; prompt: string; params: Params; refs: string[]; options: Options; target: Pixels | null };

/** Каталог міняється раз на кілька днів — година в пам'яті нікого не підведе. */
const CATALOG_TTL_MS = 60 * 60 * 1000;
const MAX_COUNT = 8;
const GALLERY_LIMIT = 120;
/** Стеля Image API на референси в одному запиті. */
const MAX_REFS = 16;
/** Референс важчий за це їде зменшеним JPEG: base64 додає третину, а моделі досить і меншого. */
const REF_INLINE_BYTES = 2 * 1024 * 1024;
const REF_MAX_SIDE = 2048;
/** JPEG кладе розмір після EXIF і таблиць — із запасом на них. */
const HEADER_BYTES = 256 * 1024;
const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};
const REF_TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };
/** Ці поля пісочниця збирає сама — з форми їх не беремо. */
const RESERVED = new Set(["model", "prompt", "n", "stream", "input_references", "provider"]);
/** Ярус замість пікселів: `size: "2K"` — те саме, що `resolution`. */
const SIZE_TIER = /^(512|768|1K|2K|4K)$/i;

/**
 * Пісочниця моделей картинок OpenRouter.
 *
 * Поруч із Krea, а не замість неї: тут порівнюють чужі моделі на тих самих
 * промптах, перш ніж пускати котрусь у крок мініатюри. Кожен кадр — платний
 * запит, тож серія йде по одному кадру, а ціна прогону видна одразу.
 * Зупинка обриває й поточний запит: OpenRouter не бере грошей за картинку,
 * якої не віддав.
 *
 * Черга відеокарти тут ні до чого: рахує OpenRouter, а не наша залізниця.
 */
@Injectable()
export class ImageLabService {
  static readonly OUT_DIR = path.join(defaultVideoApp.out, "thumbs", "_openrouter");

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
  ) {}

  async models(force = false): Promise<ImageModels> {
    const stale = !this.catalog.fetchedAt || Date.now() - this.catalog.fetchedAt > CATALOG_TTL_MS;
    if (force || stale) await this.refresh();

    const favorites = this.favorites();
    const models: ImageModel[] = ImageFavorites.order(this.catalog.models, favorites).map((m) => ({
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
    const next = ImageFavorites.toggle(this.favorites(), id, on);
    this.settings.set(ImageFavorites.KEY, ImageFavorites.serialize(next));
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

    const count = Math.min(Math.max(Math.round(Number(input.count) || 1), 1), MAX_COUNT);
    const { params, target } = ImageLabService.sized(ImageLabService.clean(input.params));
    const refs = ImageLabService.refs(input.refs);
    this.checkRefs(model, refs.length);
    const options = ImageLabService.options(input.options);

    this.run = { model, count, shots: [], spent: 0 };
    const signal = this.bench.begin({ done: 0, total: count, message: "чекаю першу картинку" });
    void this.execute(key, { model, prompt, params, refs, options, target }, count, signal);
    return this.status();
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
    if (model) dirs = dirs.filter((d) => d === ImageLabService.folder(model));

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
        if (!shot.width) Object.assign(shot, await ImageLabService.measure(shot.path));
        shots.push(shot);
      }
    }
    return shots.sort((a, b) => b.createdAt - a.createdAt).slice(0, GALLERY_LIMIT);
  }

  private async execute(key: string, run: Run, count: number, signal: AbortSignal): Promise<void> {
    const dir = path.join(ImageLabService.OUT_DIR, ImageLabService.folder(run.model));
    try {
      await mkdir(dir, { recursive: true });
      const references = await Promise.all(run.refs.map((ref) => ImageLabService.inline(ref, signal)));
      // Що саме пішло моделі — у журнал: інакше «модель проігнорувала картинки» й
      // «картинок не було» виглядають однаково.
      if (run.refs.length) {
        this.bench.log(`референси: ${run.refs.map((ref, i) => `${i + 1}) ${path.basename(ref)}`).join(", ")}`);
      }

      for (let i = 0; i < count && !signal.aborted; i++) {
        const began = Date.now();
        const { images, cost, dropped } = await this.client.generate(
          key,
          { model: run.model, prompt: run.prompt, params: run.params, references, options: run.options },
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
          const saved = await ImageLabService.save(dir, stamp, image, run.target);
          const shot: ImageShot = {
            path: saved.file,
            model: run.model,
            prompt: run.prompt,
            params: run.params,
            ...(Object.keys(run.options).length ? { options: run.options } : {}),
            ...(run.refs.length ? { refs: run.refs } : {}),
            // Ціна — за запит, а не за кожну з картинок у ньому.
            cost: j === 0 ? cost : null,
            createdAt: Date.now(),
            ...saved.size,
          };
          await writeFile(path.join(dir, `${stamp}.json`), `${JSON.stringify(shot, null, 2)}\n`, "utf8");
          this.run.shots.push(shot);
          if (saved.size.width) {
            const got = `${saved.size.width}×${saved.size.height}`;
            sizes.push(
              saved.size.native
                ? `${saved.size.native.width}×${saved.size.native.height} → ${got}`
                : saved.offAspect
                  ? `${got} — не та пропорція, не обрізаю`
                  : got,
            );
          }
        }

        const took = ((Date.now() - began) / 1000).toFixed(1);
        const price = cost !== null ? ` · $${ImageLabService.usd(cost)}` : "";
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

  /**
   * Кадр на диск. Попросили точні пікселі, а постачальник підігнав під свою
   * сітку — кадр зрізається до просимого, а віддане лишається в сайдкарі.
   * Інша пропорція не зрізається зовсім.
   * Зупинка сюди не доходить: за картинку вже заплачено, її треба зберегти.
   */
  private static async save(
    dir: string,
    stamp: string,
    image: { bytes: Buffer; mediaType: string },
    target: Pixels | null,
  ): Promise<{ file: string; size: Pick<ImageShot, "width" | "height" | "native">; offAspect?: boolean }> {
    const ext = EXT[image.mediaType] ?? "png";
    const got = ImageSize.read(image.bytes);
    const file = path.join(dir, `${stamp}.${ext}`);

    if (!target || !got || (got.width === target.width && got.height === target.height)) {
      await writeFile(file, image.bytes);
      return { file, size: got ?? {} };
    }
    // Модель намалювала іншу пропорцію (не взяла розміру) — зрізати її до рамки
    // означало б відрізати текст згори й знизу. Лишаємо, як є.
    if (!ImageSize.sameAspect(got, target)) {
      await writeFile(file, image.bytes);
      return { file, size: got, offAspect: true };
    }

    const native = path.join(dir, `${stamp}.native.${ext}`);
    // WebP ffmpeg пише, але PNG для мініатюри звичніший; JPEG лишається JPEG.
    const fitted = path.join(dir, `${stamp}.${ext === "jpg" ? "jpg" : "png"}`);
    await writeFile(native, image.bytes);
    try {
      await fitCover(native, fitted, target.width, target.height);
    } catch {
      // ffmpeg не впорався — краще віддане моделлю, ніж жодного.
      await writeFile(file, image.bytes);
      return { file, size: got };
    } finally {
      await rm(native, { force: true });
    }
    return { file: fitted, size: { ...target, native: got } };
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
   * картинку, без референса відповідає 400, тож краще сказати одразу. Моделі, якої каталог ще не знає, не перевіряємо — хай скаже OpenRouter.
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
    return ImageFavorites.parse(this.settings.get(ImageFavorites.KEY));
  }

  /** Лише прості значення: тіло запиту йде до OpenRouter як є. */
  private static clean(raw: Record<string, unknown> | undefined): Params {
    const out: Params = {};
    for (const [name, value] of Object.entries(raw ?? {})) {
      if (!/^[a-z0-9_]+$/i.test(name) || RESERVED.has(name)) continue;
      if (typeof value === "string" && value.trim()) out[name] = value.trim();
      if (typeof value === "number" && Number.isFinite(value)) out[name] = value;
      if (typeof value === "boolean") out[name] = value;
    }
    return out;
  }

  /**
   * `size` пікселями головний: OpenRouter відбиває запит, де поруч із ним
   * `aspect_ratio` чи `resolution` не збігаються, тож ці двоє мовчать.
   */
  private static sized(params: Params): { params: Params; target: Pixels | null } {
    if (params.size === undefined) return { params, target: null };
    const target = ImageSize.parse(params.size);
    if (target) {
      const { aspect_ratio: _ratio, resolution: _resolution, ...rest } = params;
      return { params: { ...rest, size: ImageSize.format(target) }, target };
    }
    if (typeof params.size === "string" && SIZE_TIER.test(params.size)) return { params, target: null };
    throw new Error("розмір — ширина x висота, від 64 до 8192 пікселів");
  }

  /** Референс — лише картинка з теки еталонів чи з кадрів пісочниці: інші файли машини сюди не їдуть. */
  private static refs(raw: unknown): string[] {
    if (raw === undefined || raw === null) return [];
    if (!Array.isArray(raw)) throw new Error("референси — список шляхів");
    const roots = [thumbRefsDir, ImageLabService.OUT_DIR];
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item !== "string" || !item.trim()) continue;
      const full = path.resolve(item);
      const inside = roots.some((root) => {
        const rel = path.relative(root, full);
        return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
      });
      if (!inside || !REF_TYPES[path.extname(full).toLowerCase()]) {
        throw new Error(`референс поза еталонами й кадрами пісочниці: ${path.basename(item)}`);
      }
      if (!out.includes(full)) out.push(full);
    }
    if (out.length > MAX_REFS) throw new Error(`не більше ${MAX_REFS} референсів за раз`);
    return out;
  }

  /** Параметри постачальника: ключі — прості імена, значення — те, що переживе JSON. */
  private static options(raw: unknown): Options {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: Options = {};
    for (const [slug, values] of Object.entries(raw as Record<string, unknown>)) {
      if (!/^[a-z0-9._/-]+$/i.test(slug) || !values || typeof values !== "object" || Array.isArray(values)) continue;
      const kept: Record<string, unknown> = {};
      for (const [name, value] of Object.entries(values as Record<string, unknown>)) {
        if (!/^[a-z0-9_]+$/i.test(name) || value === undefined || value === null || value === "") continue;
        if (typeof value === "number" && !Number.isFinite(value)) continue;
        kept[name] = JSON.parse(JSON.stringify(value)) as unknown;
      }
      if (Object.keys(kept).length) out[slug] = kept;
    }
    return out;
  }

  private static async inline(file: string, signal: AbortSignal): Promise<string> {
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) throw new Error(`немає референса: ${path.basename(file)}`);
    if (info.size <= REF_INLINE_BYTES) {
      const type = REF_TYPES[path.extname(file).toLowerCase()] ?? "image/png";
      return `data:${type};base64,${(await readFile(file)).toString("base64")}`;
    }
    const jpeg = await shrinkToJpeg(file, REF_MAX_SIDE, signal);
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  }

  /** Розмір із заголовка: розмір кадру лежить у перших кілобайтах, файл цілим читати ні до чого. */
  private static async measure(file: string): Promise<Partial<Pixels>> {
    const handle = await open(file, "r").catch(() => null);
    if (!handle) return {};
    try {
      const head = Buffer.alloc(HEADER_BYTES);
      const { bytesRead } = await handle.read(head, 0, HEADER_BYTES, 0);
      return ImageSize.read(head.subarray(0, bytesRead)) ?? {};
    } finally {
      await handle.close();
    }
  }

  /** «0» і «0.007», а не «0.0000» і «0.0070»: хвостові нулі читаються як точність, якої немає. */
  private static usd(value: number): string {
    return String(Number(value.toFixed(4)));
  }

  /** `google/gemini-3.1-flash-image` → `google__gemini-3.1-flash-image`: тека на модель. */
  private static folder(model: string): string {
    return model.replace(/[^a-z0-9._-]+/gi, "__");
  }
}
