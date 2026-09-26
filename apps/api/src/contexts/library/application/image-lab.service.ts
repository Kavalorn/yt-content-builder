import { Injectable } from "@nestjs/common";
import type { ImageLab, ImageModel, ImageModels, ImageShot } from "@ycb/contracts";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { defaultVideoApp } from "../../../platform/config";
import { ProviderKeyStore } from "../../assistant/public-api";
import { SettingsService } from "../../settings/public-api";
import { Bench } from "../domain/bench";
import { ImageFavorites } from "../domain/image-favorites";
import type { CatalogModel } from "../infrastructure/openrouter/image-catalog.parser";
import { OpenRouterImagesClient } from "../infrastructure/openrouter/openrouter-images.client";

export type ImageLabInput = {
  model?: string;
  prompt?: string;
  count?: number;
  params?: Record<string, unknown>;
};

type Params = ImageShot["params"];

/** Каталог міняється раз на кілька днів — година в пам'яті нікого не підведе. */
const CATALOG_TTL_MS = 60 * 60 * 1000;
const MAX_COUNT = 8;
const GALLERY_LIMIT = 120;
const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/**
 * Пісочниця моделей картинок OpenRouter.
 *
 * Поруч із Krea, а не замість неї: тут порівнюють чужі моделі на тих самих
 * промптах, перш ніж пускати котрусь у крок мініатюри. Кожен кадр — платний
 * запит, тож серія йде по одному кадру й зупиняється між ними, а ціна
 * прогону видна одразу.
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
    const params = ImageLabService.clean(input.params);

    this.run = { model, count, shots: [], spent: 0 };
    const signal = this.bench.begin({ done: 0, total: count, message: "чекаю першу картинку" });
    void this.execute(key, { model, prompt, params }, count, signal);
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
        if (shot?.path) shots.push(shot);
      }
    }
    return shots.sort((a, b) => b.createdAt - a.createdAt).slice(0, GALLERY_LIMIT);
  }

  private async execute(
    key: string,
    request: { model: string; prompt: string; params: Params },
    count: number,
    signal: AbortSignal,
  ): Promise<void> {
    const dir = path.join(ImageLabService.OUT_DIR, ImageLabService.folder(request.model));
    try {
      await mkdir(dir, { recursive: true });
      for (let i = 0; i < count && !signal.aborted; i++) {
        const began = Date.now();
        const { images, cost } = await this.client.generate(key, request, signal);
        if (cost !== null) this.run.spent += cost;

        for (const [j, image] of images.entries()) {
          const stamp = `${began}_${i}${images.length > 1 ? `_${j}` : ""}`;
          const file = path.join(dir, `${stamp}.${EXT[image.mediaType] ?? "png"}`);
          await writeFile(file, image.bytes);
          const shot: ImageShot = {
            path: file,
            ...request,
            // Ціна — за запит, а не за кожну з картинок у ньому.
            cost: j === 0 ? cost : null,
            createdAt: Date.now(),
          };
          await writeFile(path.join(dir, `${stamp}.json`), `${JSON.stringify(shot, null, 2)}\n`, "utf8");
          this.run.shots.push(shot);
        }

        const took = ((Date.now() - began) / 1000).toFixed(1);
        this.bench.log(`кадр ${i + 1}: ${took} с${cost !== null ? ` · $${cost.toFixed(4)}` : ""}`);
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

  private favorites(): string[] {
    return ImageFavorites.parse(this.settings.get(ImageFavorites.KEY));
  }

  /** Лише прості значення: тіло запиту йде до OpenRouter як є. */
  private static clean(raw: Record<string, unknown> | undefined): Params {
    const out: Params = {};
    for (const [name, value] of Object.entries(raw ?? {})) {
      if (!/^[a-z0-9_]+$/i.test(name) || name === "model" || name === "prompt") continue;
      if (typeof value === "string" && value.trim()) out[name] = value.trim();
      if (typeof value === "number" && Number.isFinite(value)) out[name] = value;
      if (typeof value === "boolean") out[name] = value;
    }
    return out;
  }

  /** `google/gemini-3.1-flash-image` → `google__gemini-3.1-flash-image`: тека на модель. */
  private static folder(model: string): string {
    return model.replace(/[^a-z0-9._-]+/gi, "__");
  }
}
