import { config, myVideo } from "../../config";
import { addCost } from "../../db";
import { videoDirName } from "../naming";
import {
  availableLogos,
  designThumb,
  headline,
  promotePick,
  publishStills,
  renderVariants,
  thumbCompositionId,
  thumbPaths,
} from "../thumb";
import type { Step } from "../types";

/**
 * Крок 7: мініатюра.
 *
 * Стоїть після рендеру навмисно — і не лише щоб не тримати конвеєр. До цього
 * моменту вже існують кадри самого відео, а кращого матеріалу для мініатюри не
 * дає жодна генерація: це буквально те, що людина побачить, натиснувши на неї.
 *
 * Композицію пише Клод, малює Remotion. Крок після нього рендерить варіанти й
 * стає в `waiting` — далі панель дає перебрати їх, переписати заголовок або
 * попросити перемалювати макет.
 */
export const thumbStep: Step = {
  key: "thumb",

  async isDone(ctx) {
    const p = ctx.state.thumbPath;
    return Boolean(p && (await Bun.file(p).exists()));
  },

  async run(ctx) {
    const slug = ctx.job.slug;
    const compositionId = ctx.job.composition_id;
    if (!slug || !compositionId) throw new Error("немає slug — крок 1 не завершився");

    const paths = thumbPaths(slug);
    const variants = Math.max(1, config.thumb.variants);
    // Свій заголовок переважує; назва задачі спершу вкорочується до обіцянки.
    const title = (ctx.state.thumbTitle ?? headline(ctx.job.title)).trim();
    const still = thumbCompositionId(compositionId);

    // Перескладання чіпає лише текст — композиція вже написана й лежить на місці.
    const wanted = ctx.state.thumbStage ?? "all";
    const drawn = await Bun.file(paths.component).exists();

    if (wanted === "compose" && drawn) {
      ctx.log("композиція на місці — перерендерюю лише кадри");
    } else {
      const stills = await publishStills(slug);
      if (stills.length) ctx.log(`${stills.length} кадрів відео доступні як матеріал`);

      await designThumb(
        { ...ctx, cost: (usd) => addCost(ctx.jobId, "thumb", usd) },
        {
          title: ctx.job.title,
          description: ctx.job.description,
          slug,
          compositionId,
          srcDir: myVideo.src,
          scriptPath: ctx.state.scriptPath,
          stills,
          logos: await availableLogos(videoDirName(ctx.state.videoNo!)),
          variants,
          notes: ctx.state.thumbNotes,
        },
      );

      if (!(await Bun.file(paths.component).exists())) {
        throw new Error(`Клод не створив ${paths.component}`);
      }
    }

    const text = {
      title,
      subtitle: ctx.state.thumbSubtitle ?? null,
      badge: ctx.state.thumbBadge ?? null,
    };
    const candidates = await renderVariants(ctx, {
      outDir: paths.outDir,
      compositionId: still,
      text,
      variants,
    });

    const pick = Math.min(Math.max(ctx.state.thumbPick ?? 0, 0), candidates.length - 1);
    const { png, jpg } = await promotePick(paths.outDir, candidates[pick]!, ctx.signal);

    ctx.patch({
      thumbTitle: title,
      thumbCandidates: candidates,
      thumbPick: pick,
      thumbPath: png,
      thumbJpg: jpg,
      // Прапорці одноразові: наступний запуск має знову означати «повністю».
      thumbStage: undefined,
      thumbNotes: undefined,
    });

    ctx.setArtifacts({
      ...text,
      candidates,
      pick,
      path: png,
      jpg,
      component: paths.component,
      composition: still,
      suggestions: ctx.state.thumbSuggestions ?? [],
      dir: paths.outDir,
    });

    ctx.log(`мініатюра готова: ${png}`);
  },
};
