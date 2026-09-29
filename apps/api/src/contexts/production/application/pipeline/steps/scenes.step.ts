import path from "node:path";
import { Injectable } from "@nestjs/common";
import { exists, readText } from "../../../../../platform/files";
import { VideoNaming } from "../../../domain/naming";
import { Timeline, type Act } from "../../../domain/parse/timings";
import { LimitError } from "../../../../assistant/public-api";
import { RemotionCli } from "../../../infrastructure/remotion/remotion-cli";
import type { SceneBrief, SceneFacts } from "../../prompts/scenes";
import { SceneAuthor, type ModelChoice, type SceneSession } from "../../scenes/scene-author";
import { SceneStills } from "../../scenes/scene-stills";
import { SceneWorkspace } from "../../scenes/scene-workspace";
import { PipelineStep, type StepContext } from "../pipeline-step";

const TOTAL = 3;
/** Два звернення поспіль не зійшлися — справа не в дрібниці, далі це спалювання грошей. */
const REPAIRS = 2;
const FIX_LOG_MAX = 20;

/**
 * Крок 5: сцени Remotion — один виклик моделі на все відео; далі перевірка
 * збірки й кадр на акт. Ознака готовності — кадри: вони останні в ланцюжку,
 * тож обірвана робота не оголосить крок зробленим.
 */
@Injectable()
export class ScenesStep extends PipelineStep {
  readonly key = "scenes" as const;

  constructor(
    private readonly workspace: SceneWorkspace,
    private readonly author: SceneAuthor,
    private readonly stills: SceneStills,
    private readonly cli: RemotionCli,
  ) {
    super();
  }

  override async isDone(ctx: StepContext): Promise<boolean> {
    const slug = ctx.job.slug;
    if (!slug || ctx.state.videoNo === undefined) return false;
    const csv = path.join(VideoNaming.assetsDir(ctx.app, ctx.state.videoNo), "timeline.csv");
    if (!(await exists(csv))) return false;
    const acts = Timeline.parseCsv(await readText(csv));
    if (acts.length === 0) return false;
    for (const act of acts) {
      if (!(await exists(SceneWorkspace.stillPath(ctx.app, slug, SceneWorkspace.shotName(act.id))))) return false;
    }
    return exists(SceneWorkspace.stillPath(ctx.app, slug, "outro"));
  }

  async run(ctx: StepContext): Promise<void> {
    if (!ctx.state.voiceSec || !ctx.job.slug || !ctx.job.composition_id) {
      throw new Error("немає озвучки або ідентифікатора — попередні кроки не завершились");
    }
    const brief = this.workspace.brief(ctx);
    const acts = await this.workspace.acts(brief);
    if (acts.length === 0) throw new Error(`не читається ${brief.timelineCsvPath}`);
    ctx.log(`${acts.length} актів, ${brief.voiceSec.toFixed(1)} с озвучки`);

    const facts = await this.workspace.facts(brief, ctx);
    const mainPath = path.join(brief.srcDir, "Main.tsx");
    const built = await exists(mainPath);
    const session = this.author.open(ctx, brief, acts, facts);

    // Ручний вимикач догенерації: прийняте як є перевіряється й знімається, але без викликів.
    const accepted = ctx.state.scenesAccepted === true;
    if (accepted) {
      if (!built) throw new Error("приймати нема чого — композиції ще немає");
      ctx.log("композицію прийнято як є — модель на цьому кроці не кличу");
    }

    let limitAfterWork: Error | null = null;
    if (!built) {
      ctx.progress({ done: 0, total: TOTAL, message: "будую композицію" });
      limitAfterWork = await session.compose();
      if (!(await exists(mainPath))) throw new Error(`не створено ${mainPath}`);
    }

    const fixed = await this.applyFix(ctx, session, brief, facts, accepted, built);
    limitAfterWork = fixed.limit ?? limitAfterWork;
    await this.verify(ctx, session, accepted, limitAfterWork, fixed.repairWith);

    const only = built ? SceneWorkspace.reshoot(brief, session.touched) : null;
    const stills = await this.stills.shoot(ctx, brief, acts, only, TOTAL);

    // Прийняття згорає тут: падіння на кадрах не має повернути право переписати композицію.
    ctx.patch({ stills, scenesAccepted: undefined });
    ctx.setArtifacts({
      srcDir: brief.srcDir,
      compositionId: brief.compositionId,
      acts: acts.map((a: Act) => ({ act: a.id, start: a.start, end: a.end })),
      stills,
      accepted,
      limitedAfterWork: limitAfterWork !== null,
      // Панель малює артефакти, а не стан.
      fixes: ctx.state.scenesFixLog ?? [],
    });
    ctx.progress({ done: 3, total: TOTAL, message: "готово" });
  }

  /**
   * Правка, замовлена словами — рівно ці слова моделі й нічого більше. Модель
   * для неї обирає людина: правка дрібна лише на вигляд. Замовлення знімається
   * лише після вдалого виклику.
   */
  private async applyFix(
    ctx: StepContext,
    session: SceneSession,
    brief: SceneBrief,
    facts: SceneFacts,
    accepted: boolean,
    built: boolean,
  ): Promise<{ limit: Error | null; repairWith: ModelChoice }> {
    const fix = ctx.state.scenesFix?.trim();
    if (!fix) return { limit: null, repairWith: null };
    if (accepted) {
      ctx.log("композицію прийнято як є — замовлену правку цього разу не вношу", "warn");
      return { limit: null, repairWith: null };
    }
    if (!built) {
      ctx.log("композицію щойно написано наново — правка з минулого разу вже ні про що", "warn");
      ctx.patch({ scenesFix: undefined, scenesFixShot: undefined, scenesFixProfile: undefined });
      return { limit: null, repairWith: null };
    }

    const shot = ctx.state.scenesFixShot;
    const hasShot = shot ? await exists(shot) : false;
    const wanted = ctx.state.scenesFixProfile ?? null;
    ctx.progress({ done: 0, total: TOTAL, message: "вношу правку" });
    ctx.log(`правка: ${fix}`);
    if (shot && !hasShot) ctx.log(`знімка ${shot} немає на диску — правлю за текстом`, "warn");
    else if (hasShot) ctx.log(`зі знімком: ${shot}`);
    if (wanted) ctx.log(`правка йде на ${wanted.model}${wanted.effort ? ` / ${wanted.effort}` : ""} — так обрали в панелі`);

    const limit = await session.fix(
      {
        text: fix,
        shot: hasShot ? shot : null,
        scenes: await this.workspace.sceneFiles(brief),
        sentences: facts.sentences,
        fileBound: facts.kit.fileBound,
        library: facts.library,
      },
      wanted,
    );
    ctx.patch({
      scenesFix: undefined,
      scenesFixShot: undefined,
      scenesFixProfile: undefined,
      scenesFixLog: [...(ctx.state.scenesFixLog ?? []), { at: Date.now(), text: fix, ...(hasShot ? { shot } : {}) }].slice(
        -FIX_LOG_MAX,
      ),
    });
    // Лагодження після правки — про той самий десяток рядків, тож на тій самій моделі.
    return { limit, repairWith: wanted };
  }

  /**
   * Лінт ганяє й модель, але обірваний виклик лишає напівзміну. Зламану
   * композицію віддаємо назад моделі з виводом лінта — окрім прийнятої як є
   * (домовлялись без викликів) і обірваної лімітом (наступний упреться в нього ж).
   */
  private async verify(
    ctx: StepContext,
    session: SceneSession,
    accepted: boolean,
    limitAfterWork: Error | null,
    wanted: ModelChoice,
  ): Promise<void> {
    let limit = limitAfterWork;
    for (let attempt = 0; ; attempt++) {
      ctx.progress({ done: 1, total: TOTAL, message: "перевіряю типи" });
      const checked = await this.cli.lint(ctx.app, ctx.signal);
      if (checked.ok) {
        ctx.log(attempt === 0 ? "lint пройшов" : `lint пройшов після ${attempt} лагоджень`);
        return;
      }

      const tail = checked.output.split("\n").slice(-40).join("\n");
      if (accepted) {
        throw new Error(
          `композицію прийнято як є, але вона не збирається:\n${tail}\n\n` +
            "Поправте руками або зніміть прийняття й перезапустіть крок.",
        );
      }
      if (limit) {
        throw new Error(
          `ліміт моделі вичерпано, а композиція не збирається: ${limit.message}. ` +
            `Перезапустіть крок, коли ліміт відновиться.\n${tail}`,
        );
      }
      if (attempt >= REPAIRS) throw new Error(`композиція не збирається після ${REPAIRS} спроб полагодити:\n${tail}`);

      ctx.log(`композиція не збирається — прошу полагодити (спроба ${attempt + 1} з ${REPAIRS})`, "warn");
      ctx.log(tail, "debug");
      limit = await ScenesStep.repair(session, tail, wanted);
    }
  }

  /** Ліміт — не поламаний код: кажемо про це прямо, щоб людина не шукала помилку в композиції. */
  private static async repair(session: SceneSession, tail: string, wanted: ModelChoice) {
    try {
      return await session.repair(tail, wanted);
    } catch (error) {
      if (error instanceof LimitError) {
        throw new Error(
          `ліміт моделі вичерпано, композиція лишилась недобудованою: ${error.message}. ` +
            "Перезапустіть крок, коли ліміт відновиться — недороблене доробиться, заново все не переписуватиметься.",
        );
      }
      throw error;
    }
  }
}
