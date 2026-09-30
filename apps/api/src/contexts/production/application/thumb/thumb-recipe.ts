import { rm } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { ThumbTemplateText, type ThumbTemplate, type ThumbValues } from "@ycb/contracts";
import { config } from "../../../../platform/config";
import { toThumbPng } from "../../../../platform/ffmpeg";
import {
  AssetLibraryService,
  ImageRecipeRunner,
  ThumbTemplateService,
  type ThumbLibraryRefs,
  type ThumbPlan,
} from "../../../library/public-api";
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
    let lib: ThumbLibraryRefs = { refs: [], labels: [], note: "" };
    if (template.library) lib = await this.library(ctx, template, values, rendered.text);
    else ctx.log("«З бібліотеки» в шаблоні знято — лише його референси");
    // Шаблон із референсами бібліотеки: модель, параметри й промпт судді — ті самі.
    const drawn: ThumbTemplate = { ...template, refs: [...template.refs, ...lib.refs] };
    const prompt = rendered.text + lib.note;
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
      const found = await this.hunt(ctx, paths, drawn, recipe, values, count);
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
   * Файли бібліотеки для кадру: з наборів, підкладених мініатюрі, чию назву
   * знайдено в назві, описі, сценарії чи написі з промпту, — після референсів
   * шаблону і скільки влізе в ліміт моделі. Пісочниця рахує так само. Лише
   * коли в шаблоні стоїть «З бібліотеки».
   */
  private async library(
    ctx: StepContext,
    template: ThumbTemplate,
    values: ThumbValues,
    prompt: string,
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
    const room = cap - template.refs.length;
    if (room <= 0) {
      ctx.log(
        `${template.model} бере не більше ${cap} референсів, і шаблон займає всі — файли бібліотеки не йдуть (знайдено ${plan.found})`,
        "warn",
      );
      return none;
    }

    const lib = await this.assets.thumbRefs(AssetLibraryService.fit(plan, room), template.refs.length, ctx.signal, (m) =>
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
    count: number,
  ): Promise<{ candidates: string[]; frame: string | null; verdict: string; rounds: number }> {
    // Судді не потрібен увесь сценарій: йому звіряти напис, а не читати відео.
    const judged = ThumbTemplateText.render(template.prompt, {
      ...values,
      scenario: "[the video script]",
      hook: "[the opening of the video script]",
    }).text;
    const [top, bottom] = ThumbConcepts.quotedLines(judged);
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
      { model: template.model, prompt: recipe.prompt, params: template.params, refs: template.refs, options: template.options },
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
