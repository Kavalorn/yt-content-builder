import { rm } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { ThumbTemplateText, type ThumbImage, type ThumbTemplate, type ThumbValues } from "@ycb/contracts";
import { config } from "../../../../platform/config";
import { toThumbPng } from "../../../../platform/ffmpeg";
import { exists } from "../../../../platform/files";
import {
  AssetLibraryService,
  ImageRecipeRunner,
  ThumbTemplateService,
  type ThumbLibraryRefs,
  type ThumbPlan,
} from "../../../library/public-api";
import type { JobState } from "../../domain/job";
import { ThumbConcepts } from "../../domain/thumb/thumb-concepts";
import { NeedsInput, type StepContext } from "../pipeline/pipeline-step";
import { ThumbCritic } from "./thumb-critic";
import { ThumbFiles, type ThumbPaths } from "./thumb-files";
import { ThumbVariables } from "./thumb-variables";

/** Кадрів за один прогін кроку — кожен окремий платний запит. */
const MAX_BATCH = 8;

/** Що з шаблону пішло моделі — у панель кроку. */
export type RecipeArtifacts = {
  id: string;
  name: string;
  model: string;
  /** Промпт із підставленими змінними — рівно те, що бачила модель. */
  prompt: string;
  missing: string[];
  unknown: string[];
  refs: number;
  /** Файли бібліотеки, що пішли референсами після шаблонних. */
  library: string[];
  spent: number;
};

/** Що людина дописала до промпту на кроці: свої картинки, свій напис і вільний текст. */
export type ThumbAddendum = {
  /** Хвіст промпту; порожньо — дописувати нічого. */
  text: string;
  top: string | null;
  bottom: string | null;
  extra: string;
};

/**
 * Крок 7 за шаблоном: промпт шаблону зі змінними задачі йде прямо моделі
 * OpenRouter разом із референсами — без Клода-перекладача.
 *
 * Кадри серії приводяться до 1280×720: YouTube приймає саме таку, а модель
 * віддає свій розмір. Людина обирає з серії й догенеровує.
 * У режимі `авто` береться перший кадр; якщо ввімкнено перевірку напису —
 * Клод дивиться на кадри й бере той, де текст без помилок, або просить ще
 * пачку. Сам промпт Клод не пише й не править.
 */
@Injectable()
export class ThumbRecipe {
  constructor(
    private readonly templates: ThumbTemplateService,
    private readonly runner: ImageRecipeRunner,
    private readonly variables: ThumbVariables,
    private readonly critic: ThumbCritic,
    private readonly files: ThumbFiles,
    private readonly assets: AssetLibraryService,
  ) {}

  /**
   * Шаблон задачі, а без свого — шаблон за замовчуванням її каналу. Свій
   * видалено чи в каналу типового немає — пауза з поясненням: малювати нема
   * чим, а шаблоном сусіднього каналу — не те, що просили.
   */
  resolve(ctx: StepContext): ThumbTemplate {
    const id = ctx.state.thumbTemplate;
    if (id) {
      const own = this.templates.get(id);
      if (!own) throw new NeedsInput("шаблон мініатюри цієї задачі видалено — оберіть інший у панелі кроку");
      return own;
    }
    const fallback = this.templates.get(this.templates.defaultId(ctx.job.channel_id));
    if (!fallback) {
      throw new NeedsInput(
        "у каналу немає шаблону мініатюри за замовчуванням — оберіть шаблон у панелі кроку або задайте каналу на сторінці «Мініатюри»",
      );
    }
    ctx.log(`свого шаблону в задачі немає — беру типовий «${fallback.name}»`);
    return fallback;
  }

  async run(ctx: StepContext, paths: ThumbPaths, template: ThumbTemplate): Promise<void> {
    const values = await this.variables.values(ctx.job, ctx.state);
    const rendered = ThumbTemplateText.render(template.prompt, values);
    if (rendered.unknown.length) {
      ctx.log(`невідомі змінні в шаблоні лишились як є: ${rendered.unknown.map((n) => `{{${n}}}`).join(", ")}`, "warn");
    }
    if (rendered.missing.length) {
      ctx.log(`порожні змінні: ${rendered.missing.map((n) => `{{${n}}}`).join(", ")}`, "warn");
    }
    const images = await this.images(ctx, template);
    const addendum = ThumbRecipe.addendum(ctx.state, images, template.refs.length);
    if (addendum.top || addendum.bottom) {
      ctx.log(`свій напис: ${[addendum.top, addendum.bottom].filter(Boolean).map((line) => `«${line}»`).join(" / ")}`);
    }
    if (addendum.extra) ctx.log(`дописка до промпту: ${addendum.extra.length} знаків`);
    let lib: ThumbLibraryRefs = { refs: [], labels: [], note: "" };
    // Свій напис теж шукають у бібліотеці: логотип із нього має потрапити в кадр.
    if (template.library) lib = await this.library(ctx, template, values, rendered.text + addendum.text, images.length);
    else ctx.log("«З бібліотеки» в шаблоні знято — лише його референси");
    // Шаблон зі своїми картинками й бібліотекою: модель, параметри й промпт судді — ті самі.
    const drawn: ThumbTemplate = {
      ...template,
      refs: [...template.refs, ...images.map((image) => image.path), ...lib.refs],
    };
    const prompt = rendered.text + lib.note + addendum.text;
    ctx.log(`шаблон «${template.name}» → ${template.model}, промпт ${prompt.length} знаків`);

    const recipe: RecipeArtifacts = {
      id: template.id,
      name: template.name,
      model: template.model,
      prompt,
      missing: rendered.missing,
      unknown: rendered.unknown,
      refs: drawn.refs.length,
      library: lib.labels,
      spent: 0,
    };
    const count = Math.min(Math.max(ctx.state.thumbCount ?? template.count, 1), MAX_BATCH);
    const known = ctx.state.thumbCandidates ?? [];
    const auto = ctx.mode === "auto";
    const check = auto && this.templates.claudeCheck();

    let candidates = known;
    let pick: number;
    let verdict: string | undefined;
    let rounds: number | undefined;

    if (check) {
      const found = await this.hunt(ctx, paths, drawn, recipe, values, addendum, count);
      candidates = found.candidates;
      verdict = found.verdict;
      rounds = found.rounds;
      if (found.frame === null) {
        ctx.patch({ thumbCandidates: candidates, thumbCount: undefined });
        ctx.setArtifacts(this.artifacts(ctx, paths, recipe, candidates, ctx.state.thumbPick ?? 0, { auto, verdict, rounds }));
        throw new NeedsInput(
          `за ${rounds} пачок (${candidates.length - known.length} кадрів) Клод не знайшов кадру без вад у написі — оберіть самі в панелі кроку`,
        );
      }
      pick = candidates.indexOf(found.frame);
    } else {
      const fresh = await this.batch(ctx, paths, drawn, recipe, count);
      candidates = [...known, ...fresh];
      // Автомат бере свіжий перший; людина, що догенеровує, зберігає свій вибір.
      pick = auto || known.length === 0 ? known.length : Math.min(Math.max(ctx.state.thumbPick ?? 0, 0), candidates.length - 1);
    }

    const { png, jpg } = await this.files.promote(paths.outDir, candidates[pick]!, ctx.signal);
    const test = (ctx.state.thumbTest ?? []).filter((file) => file !== candidates[pick]);
    ctx.patch({
      thumbCandidates: candidates,
      thumbPick: pick,
      thumbTest: test,
      thumbPath: png,
      thumbJpg: jpg,
      thumbCustom: false,
      // Одноразово: наступний запуск бере число з шаблону знову.
      thumbCount: undefined,
    });
    ctx.setArtifacts({ ...this.artifacts(ctx, paths, recipe, candidates, pick, { auto, verdict, rounds }), test, path: png, jpg });
    ctx.log(`кадрів у серії: ${candidates.length}; обрано ${pick + 1}${recipe.spent ? ` · $${recipe.spent.toFixed(4)}` : ""}`);
  }

  /**
   * Свої картинки задачі — одразу після референсів шаблону, раніше за
   * бібліотеку: їх просила людина. Файлу, якого вже немає, і того, що не
   * влазить у ліміт моделі, моделі не шлемо — і в промпті про них ні слова.
   */
  private async images(ctx: StepContext, template: ThumbTemplate): Promise<ThumbImage[]> {
    const listed = ctx.state.thumbImages ?? [];
    if (listed.length === 0) return [];
    const present: ThumbImage[] = [];
    for (const image of listed) {
      if (await exists(image.path)) present.push(image);
      else ctx.log(`своєї картинки вже немає на диску: ${path.basename(image.path)}`, "warn");
    }
    const cap = await this.runner.refCap(template.model);
    const room = Math.max(cap - template.refs.length, 0);
    if (present.length > room) {
      ctx.log(`${template.model} бере не більше ${cap} референсів — своїх картинок не влізло ${present.length - room}`, "warn");
    }
    const taken = present.slice(0, room);
    if (taken.length) {
      const first = template.refs.length + 1;
      ctx.log(`свої картинки → референси ${taken.length > 1 ? `${first}–${first + taken.length - 1}` : first}`);
    }
    return taken;
  }

  /**
   * Файли бібліотеки для кадру: з наборів, підкладених мініатюрі, чию назву
   * знайдено в назві, описі, сценарії чи написі з промпту, — після референсів
   * шаблону й своїх картинок і скільки влізе в ліміт моделі. Пісочниця рахує
   * так само. Лише коли в шаблоні стоїть «З бібліотеки».
   */
  private async library(
    ctx: StepContext,
    template: ThumbTemplate,
    values: ThumbValues,
    prompt: string,
    own: number,
  ): Promise<ThumbLibraryRefs> {
    const none = { refs: [], labels: [], note: "" };
    let plan: ThumbPlan;
    try {
      plan = await this.assets.thumbPlan(
        AssetLibraryService.thumbSources(
          { title: ctx.job.title, description: ctx.job.description, script: values.scenario ?? "" },
          prompt,
        ),
      );
    } catch (error) {
      ctx.log(`бібліотека не прочиталась: ${error instanceof Error ? error.message : String(error)}`, "warn");
      return none;
    }
    if (plan.found === 0) {
      ctx.log("бібліотека: у назві, описі, сценарії й написі нічого не знайшлось");
      return none;
    }

    const cap = await this.runner.refCap(template.model);
    const before = template.refs.length + own;
    const room = cap - before;
    if (room <= 0) {
      ctx.log(
        `${template.model} бере не більше ${cap} референсів, і шаблон${own ? " зі своїми картинками" : ""} займає всі — файли бібліотеки не йдуть (знайдено ${plan.found})`,
        "warn",
      );
      return none;
    }

    const lib = await this.assets.thumbRefs(AssetLibraryService.fit(plan, room), before, ctx.signal, (m) =>
      ctx.log(m, "warn"),
    );
    if (lib.labels.length < plan.found) {
      ctx.log(`у ліміт моделі не влізло ${plan.found - lib.labels.length} з ${plan.found} файлів бібліотеки`, "warn");
    }
    if (lib.labels.length) ctx.log(`бібліотека → референси: ${lib.labels.join(", ")}`);
    return lib;
  }

  /** Пачки, поки Клод не знайде кадру з чистим написом. Промпт він не чіпає. */
  private async hunt(
    ctx: StepContext,
    paths: ThumbPaths,
    template: ThumbTemplate,
    recipe: RecipeArtifacts,
    values: ThumbValues,
    addendum: ThumbAddendum,
    count: number,
  ): Promise<{ candidates: string[]; frame: string | null; verdict: string; rounds: number }> {
    // Судді не потрібен увесь сценарій: йому звіряти напис, а не читати відео.
    const rendered = ThumbTemplateText.render(template.prompt, {
      ...values,
      scenario: "[the video script]",
      hook: "[the opening of the video script]",
    }).text;
    const judged = rendered + addendum.text;
    // Свій рядок — еталон напевно; без нього — те, що шаблон узяв у лапки.
    const [quotedTop, quotedBottom] = ThumbConcepts.quotedLines(rendered);
    const top = addendum.top ?? quotedTop;
    const bottom = addendum.bottom ?? quotedBottom;
    const total = config.thumb.rounds;

    let candidates = ctx.state.thumbCandidates ?? [];
    let verdict = "";
    for (let round = 1; round <= total; round++) {
      const fresh = await this.batch(ctx, paths, template, recipe, count);
      candidates = [...candidates, ...fresh];
      ctx.patch({ thumbCandidates: candidates });
      const answer = await this.critic.judge(ctx, {
        files: fresh,
        top: top ?? null,
        bottom: bottom ?? null,
        prompt: judged,
        round,
        rounds: total,
      });
      verdict = answer.reason;
      if (answer.pick !== null) {
        ctx.log(`Клод узяв кадр: ${verdict}`);
        return { candidates, frame: fresh[answer.pick]!, verdict, rounds: round };
      }
      ctx.log(`пачка ${round}/${total} не пройшла: ${verdict}`, "warn");
    }
    return { candidates, frame: null, verdict, rounds: total };
  }

  /**
   * Свої картинки, напис і дописка — у самий кінець, після змінних і
   * бібліотеки: останнє слово за людиною. Картинка зветься номером, під яким
   * її бачить модель (`first` — скільки референсів перед нею), бо інакше
   * «логотип у кут» не було б до чого прикласти. Рядок напису прямо каже, що
   * заміняє рядок шаблону, — шаблон міг попросити модель вигадати напис самій.
   */
  static addendum(state: JobState, images: ThumbImage[] = [], first = 0): ThumbAddendum {
    const top = state.thumbTop?.trim() || null;
    const bottom = state.thumbBottom?.trim() || null;
    const extra = state.thumbExtra?.trim() ?? "";
    const pictures = images.length
      ? "Reference images added for this video, numbered in the order they are attached:\n" +
        images.map((image, i) => `Image ${first + i + 1}: ${image.note.trim() || "an extra reference image."}`).join("\n")
      : "";
    const lines = [
      top && `Top text, exactly as written (it replaces any top text described above): "${top}"`,
      bottom && `Bottom text, exactly as written (it replaces any bottom text described above): "${bottom}"`,
    ]
      .filter(Boolean)
      .join("\n");
    const text = [pictures, lines, extra]
      .filter(Boolean)
      .map((part) => `\n\n${part}`)
      .join("");
    return { text, top, bottom, extra };
  }

  /** Кадри моделі → кадри серії 1280×720 у теці мініатюр задачі. */
  private async batch(
    ctx: StepContext,
    paths: ThumbPaths,
    template: ThumbTemplate,
    recipe: RecipeArtifacts,
    count: number,
  ): Promise<string[]> {
    ctx.progress({ done: 0, total: count, message: `малює ${template.model}` });
    const { frames, spent } = await this.runner.run(
      {
        model: template.model,
        prompt: recipe.prompt,
        params: template.params,
        refs: template.refs,
        options: template.options,
        roots: [ThumbFiles.imagesDir(paths.outDir)],
      },
      { outDir: paths.outDir, prefix: "raw", count, signal: ctx.signal, log: (m, level) => ctx.log(m, level) },
    );
    if (spent) {
      recipe.spent += spent;
      ctx.cost(spent);
    }
    const out: string[] = [];
    for (const frame of frames) {
      const cand = path.join(paths.outDir, `cand_${path.basename(frame.file, path.extname(frame.file)).replace(/^raw_/, "or_")}.png`);
      // Оригінал моделі свого розміру → рівно 1280×720, як хоче YouTube; сам він далі не потрібен.
      await toThumbPng(frame.file, cand);
      await rm(frame.file, { force: true });
      out.push(cand);
    }
    ctx.progress({ done: count, total: count, message: "готово" });
    return out;
  }

  private artifacts(
    ctx: StepContext,
    paths: ThumbPaths,
    recipe: RecipeArtifacts,
    candidates: string[],
    pick: number,
    extra: { auto: boolean; verdict?: string; rounds?: number },
  ) {
    return {
      recipe,
      prompt: "",
      candidates,
      pick,
      test: ctx.state.thumbTest ?? [],
      path: ctx.state.thumbPath ?? null,
      jpg: ctx.state.thumbJpg ?? null,
      dir: paths.outDir,
      ...(extra.auto && extra.verdict ? { auto: true, verdict: extra.verdict, rounds: extra.rounds } : {}),
    };
  }
}
