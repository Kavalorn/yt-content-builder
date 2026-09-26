import { Injectable } from "@nestjs/common";
import { config } from "../../../../platform/config";
import { readText } from "../../../../platform/files";
import { ThumbRefDirectory } from "../../../library/public-api";
import { ThumbGenerator, ThumbGeometry } from "../../../media/public-api";
import { ThumbConcepts, type ThumbComposition } from "../../domain/thumb/thumb-concepts";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { NeedsInput, type StepContext } from "../pipeline/pipeline-step";
import type { ThumbBrief } from "../prompts/thumb";
import { ThumbCritic, type ThumbCallCtx } from "./thumb-critic";
import { ThumbFiles, type ThumbPaths } from "./thumb-files";

const EXCERPT_CHARS = 1500;

type Series = { known: string[] };
type Hunt = { frame: string | null; verdict: string; prompt: string; rounds: number };
type ExtraConcept = ThumbComposition & { letter: string; frame: string | null; verdict: string };

/**
 * Мініатюра в режимі `авто`: модель і пише промпт, і приймає кадр — інакше автомат рано чи
 * пізно вивантажив би «BREKAS» замість «BREAKS». Пачка кадрів → модель дивиться всю пачку
 * → бере придатний або йде наступна. Спроби скінчились — крок кличе людину, а не бере
 * «найменш зіпсований».
 */
@Injectable()
export class ThumbAutopilot {
  constructor(
    private readonly critic: ThumbCritic,
    private readonly files: ThumbFiles,
    private readonly generator: ThumbGenerator,
    private readonly refs: ThumbRefDirectory,
    private readonly jobs: JobRepository,
  ) {}

  async run(ctx: StepContext, paths: ThumbPaths): Promise<void> {
    const claude: ThumbCallCtx = { ...ctx, cost: (usd: number) => this.jobs.addCost(ctx.jobId, "thumb", usd) };
    const variants = Math.min(Math.max(Math.round(config.thumb.auto.variants ?? 3), 1), 3);
    // Кадри тесту, відібрані людиною, переважують, як і її промпт.
    const wantTests = variants > 1 && !ctx.state.thumbTest?.length;
    const { concept, extras } = await this.concepts(ctx, claude, wantTests ? variants : 1);

    const series: Series = { known: ctx.state.thumbCandidates ?? [] };
    const main = await this.hunt(ctx, paths, claude, concept, series, "", (fixed) => ctx.patch({ thumbPrompt: fixed }));

    if (main.frame === null) {
      ctx.setArtifacts({
        prompt: main.prompt,
        top: concept.top,
        bottom: concept.bottom,
        candidates: series.known,
        pick: ctx.state.thumbPick ?? 0,
        test: ctx.state.thumbTest ?? [],
        path: ctx.state.thumbPath ?? null,
        jpg: ctx.state.thumbJpg ?? null,
        dir: paths.outDir,
        auto: true,
      });
      throw new NeedsInput(
        `за ${config.thumb.auto.rounds} спроб (${series.known.length} кадрів) Клод не знайшов кадру без вад у тексті — ` +
          "оберіть самі в панелі кроку або перезапустіть його",
      );
    }

    const pick = series.known.indexOf(main.frame);
    const { png, jpg } = await this.files.promote(paths.outDir, main.frame, ctx.signal);
    ctx.patch({ thumbPick: pick, thumbPath: png, thumbJpg: jpg, thumbCustom: false });
    ctx.log(`Клод узяв кадр ${pick + 1} з ${series.known.length}: ${main.verdict}`);

    const { test, concepts } = await this.huntExtras(ctx, paths, claude, extras, series);
    const kept = wantTests ? test : (ctx.state.thumbTest ?? []);
    if (wantTests) ctx.patch({ thumbTest: kept });

    ctx.setArtifacts({
      prompt: main.prompt,
      top: concept.top,
      bottom: concept.bottom,
      candidates: series.known,
      pick,
      test: kept,
      path: png,
      jpg,
      dir: paths.outDir,
      auto: true,
      verdict: main.verdict,
      rounds: main.rounds,
      concepts,
    });
  }

  /** Промпт людини переважує: модель його не переписує, а дописує лише варіанти. */
  private async concepts(ctx: StepContext, claude: ThumbCallCtx, count: number) {
    const prompt = (ctx.state.thumbPrompt ?? "").trim();
    if (!prompt) {
      const [main, ...extras] = await this.critic.compose(claude, await this.brief(ctx, null, count));
      ctx.patch({ thumbPrompt: main!.prompt, thumbTop: main!.top, thumbBottom: main!.bottom });
      ctx.log(`текст мініатюри: «${main!.top}» / «${main!.bottom}»`);
      return { concept: main!, extras };
    }

    const concept: ThumbComposition = { prompt, top: ctx.state.thumbTop ?? "", bottom: ctx.state.thumbBottom ?? "" };
    if (!concept.top && !concept.bottom) {
      const [first, second] = ThumbConcepts.quotedLines(prompt);
      concept.top = first ?? "";
      concept.bottom = second ?? "";
      if (concept.top) ctx.log(`текст для звірки з промпта: «${concept.top}»${concept.bottom ? ` / «${concept.bottom}»` : ""}`);
      else ctx.log("у промпті немає тексту в лапках — суджу кадри за самим промптом", "warn");
    }

    if (count <= 1) return { concept, extras: [] };
    const extras = await this.critic.compose(claude, await this.brief(ctx, prompt, count)).catch((error: unknown) => {
      if (ctx.signal?.aborted) throw error;
      ctx.log(`варіантів для A/B-тесту немає: ${String(error)}`, "warn");
      return [];
    });
    return { concept, extras };
  }

  private async brief(ctx: StepContext, fixed: string | null, concepts: number): Promise<ThumbBrief> {
    const refs = (await this.refs.list()).filter((r) => r.used).map((r) => r.path);
    return {
      title: ctx.job.title,
      description: ctx.job.description,
      excerpt: ctx.state.scriptPath ? (await readText(ctx.state.scriptPath).catch(() => "")).slice(0, EXCERPT_CHARS) : "",
      width: config.thumb.width,
      height: config.thumb.height,
      refs,
      concepts,
      fixed,
    };
  }

  /**
   * Пачки за одним концептом, поки модель не знайде придатний. Промпт міняється
   * лише тоді, коли причину модель бачить саме в ньому. Серія спільна для всіх концептів.
   */
  private async hunt(
    ctx: StepContext,
    paths: ThumbPaths,
    claude: ThumbCallCtx,
    concept: ThumbComposition,
    series: Series,
    label: string,
    onFix?: (prompt: string) => void,
  ): Promise<Hunt> {
    const { batch, rounds } = config.thumb.auto;
    let prompt = concept.prompt;
    let verdict = "";

    for (let round = 1; round <= rounds; round++) {
      const { paths: fresh } = await this.generator.generate(ctx, {
        outDir: paths.outDir,
        prompt,
        seeds: ThumbGeometry.randomSeeds(batch),
      });
      series.known = [...series.known, ...fresh];
      ctx.patch({ thumbCandidates: series.known });

      const judged = await this.critic.judge(claude, {
        files: fresh,
        top: concept.top || null,
        bottom: concept.bottom || null,
        prompt,
        round,
        rounds,
      });
      verdict = judged.reason;
      if (judged.pick !== null) return { frame: fresh[judged.pick]!, verdict, prompt, rounds: round };

      ctx.log(`${label}пачка ${round}/${rounds} не пройшла: ${judged.reason}`, "warn");
      if (judged.promptFix && judged.promptFix !== prompt) {
        prompt = judged.promptFix;
        onFix?.(prompt);
        ctx.log(`${label}промпт виправлено — наступна пачка піде з ним`);
      }
    }
    return { frame: null, verdict, prompt, rounds };
  }

  /** Після головного й не замість нього: падає лише зупинка людиною. */
  private async huntExtras(
    ctx: StepContext,
    paths: ThumbPaths,
    claude: ThumbCallCtx,
    extras: ThumbComposition[],
    series: Series,
  ): Promise<{ test: string[]; concepts: ExtraConcept[] }> {
    const test: string[] = [];
    const concepts: ExtraConcept[] = [];

    for (const [i, extra] of extras.entries()) {
      const letter = "BC"[i];
      if (!letter) break;
      ctx.log(`варіант ${letter} для A/B-тесту: «${extra.top}» / «${extra.bottom}»`);
      try {
        const found = await this.hunt(ctx, paths, claude, extra, series, `${letter}: `);
        concepts.push({ ...extra, prompt: found.prompt, letter, frame: found.frame, verdict: found.verdict });
        if (found.frame) test.push(found.frame);
        else ctx.log(`варіант ${letter} не вийшов — тест буде без нього`, "warn");
      } catch (error) {
        if (ctx.signal?.aborted) throw error;
        concepts.push({ ...extra, letter, frame: null, verdict: String(error) });
        ctx.log(`варіант ${letter} зірвався — тест буде без нього: ${String(error)}`, "warn");
      }
    }
    return { test, concepts };
  }
}
