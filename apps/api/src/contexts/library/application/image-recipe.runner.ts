import { Injectable } from "@nestjs/common";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { ProviderKeyStore } from "../../assistant/public-api";
import { OpenRouterImagesClient } from "../infrastructure/openrouter/openrouter-images.client";
import { ImageLabService } from "./image-lab.service";
import { ImageRequest, type ImageOptions, type ImageParams } from "./image-request";

/** Що малювати: промпт уже з підставленими змінними. */
export type ImageRecipe = {
  model: string;
  prompt: string;
  params: Record<string, unknown>;
  refs: string[];
  options: unknown;
  /** Ще теки, з яких можна брати референси, — свої картинки задачі. */
  roots?: string[];
};

export type RecipeFrame = { file: string; cost: number | null; width?: number; height?: number };

export type RecipeRun = {
  /** Тека для кадрів. */
  outDir: string;
  /** Початок імені файлу: `cand` — кадри серії кроку. */
  prefix: string;
  count: number;
  signal: AbortSignal;
  log: (message: string, level?: "info" | "warn") => void;
};

/**
 * Кадри за рецептом шаблону — для кроку мініатюри. Той самий запит, що в
 * пісочниці: параметри, розмір, референси й повтор без розміру, якого модель
 * не бере. Кожен кадр — окремий платний запит, по одному.
 */
@Injectable()
export class ImageRecipeRunner {
  constructor(
    private readonly client: OpenRouterImagesClient,
    private readonly keys: ProviderKeyStore,
    private readonly lab: ImageLabService,
  ) {}

  /** Скільки референсів модель бере за раз — так, як це читає пісочниця. */
  refCap(model: string): Promise<number> {
    return this.lab.refCap(model);
  }

  async run(recipe: ImageRecipe, run: RecipeRun): Promise<{ frames: RecipeFrame[]; spent: number }> {
    const key = this.keys.get("openrouter");
    if (!key) throw new Error("немає ключа OpenRouter — додайте його в налаштуваннях");
    if (!recipe.prompt.trim()) throw new Error("порожній промпт — моделі нема що малювати");

    const sized = ImageRequest.sized(ImageRequest.clean(recipe.params));
    const target = sized.target;
    let params = sized.params;
    const refs = ImageRequest.refs(recipe.refs, recipe.roots);
    const options: ImageOptions = ImageRequest.options(recipe.options);

    await mkdir(run.outDir, { recursive: true });
    const references = await Promise.all(refs.map((ref) => ImageRequest.inline(ref, run.signal)));
    if (refs.length) run.log(`референси: ${refs.map((ref, i) => `${i + 1}) ${path.basename(ref)}`).join(", ")}`);

    const frames: RecipeFrame[] = [];
    let spent = 0;
    for (let i = 0; i < run.count && !run.signal.aborted; i++) {
      const began = Date.now();
      const { images, cost, dropped } = await this.client.generate(
        key,
        { model: recipe.model, prompt: recipe.prompt, params: params as ImageParams, references, options },
        run.signal,
      );
      if (cost !== null) spent += cost;
      if (dropped.length) {
        params = Object.fromEntries(Object.entries(params).filter(([name]) => !dropped.includes(name)));
        run.log(`модель не бере ${dropped.join(", ")} — малюю без цього, розмір підганяю сам`, "warn");
      }

      const notes: string[] = [];
      for (const [j, image] of images.entries()) {
        const stamp = `${run.prefix}_${began}_${i}${images.length > 1 ? `_${j}` : ""}`;
        const saved = await ImageRequest.save(run.outDir, stamp, image, target);
        frames.push({ file: saved.file, cost: j === 0 ? cost : null, ...saved.size });
        const note = ImageRequest.sizeNote(saved);
        if (note) notes.push(note);
      }
      const took = ((Date.now() - began) / 1000).toFixed(1);
      const price = cost !== null ? ` · $${ImageRequest.usd(cost)}` : "";
      run.log(`кадр ${i + 1}/${run.count}: ${took} с${price}${notes.length ? ` · ${notes.join(", ")}` : ""}`);
    }
    return { frames, spent };
  }
}
