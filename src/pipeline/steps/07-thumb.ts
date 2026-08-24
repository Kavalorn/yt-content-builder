import { readdir } from "node:fs/promises";
import path from "node:path";
import { config, myVideo } from "../../config";
import { addCost } from "../../db";
import { toJpeg } from "../../runners/ffmpeg";
import { videoDirName } from "../naming";
import {
  availableLogos,
  designThumb,
  headline,
  installCustomThumb,
  promotePick,
  publishStills,
  renderVariants,
  thumbCompositionId,
  thumbPaths,
} from "../thumb";
import { NeedsInput, type Step, type StepContext } from "../types";

/** Текст на мініатюрі: у ручному режимі він лише підпис до вже готового файлу. */
type ThumbText = { title: string; subtitle: string | null; badge: string | null };

/** Імена, під якими картинку кладуть у теку руками, повз панель. */
const HAND_PLACED = /^(upload|manual)\.(png|jpe?g|webp)$/i;

async function firstOnDisk(candidates: (string | undefined)[]): Promise<string | null> {
  for (const p of candidates) {
    if (p && (await Bun.file(p).exists())) return p;
  }
  return null;
}

/** Файл, покладений у теку відео повз інтерфейс, — його теж треба помітити. */
async function handPlaced(outDir: string): Promise<string | null> {
  let names: string[];
  try {
    names = await readdir(outDir);
  } catch {
    return null;
  }
  const found = names.find((n) => HAND_PLACED.test(n));
  return found ? path.join(outDir, found) : null;
}

/**
 * Ручна мініатюра: жодного виклику, лише файл.
 *
 * Диск головніший за стан у базі — так само, як із ручним сценарієм. Картинку
 * могли завантажити панеллю, а могли просто кинути в теку відео; крок бере те,
 * що справді лежить, і не має чим це підмінити.
 *
 * Немає файлу — це не помилка, а пауза: `NeedsInput` звільняє слот черги й
 * лишає крок у `awaiting_input`, поки картинку не принесуть. Падати тут було б
 * неправильно — робити ж нічого не зламалось, просто ще нема з чого.
 */
async function layManualThumb(
  ctx: StepContext,
  paths: ReturnType<typeof thumbPaths>,
  text: ThumbText,
): Promise<void> {
  ctx.progress({ done: 0, total: 1, message: "шукаю картинку" });

  let png = await firstOnDisk([ctx.state.thumbPath, paths.png]);
  let jpg = png ? await firstOnDisk([ctx.state.thumbJpg, paths.jpg]) : null;

  // Кинуте в теку руками ще не кадр мініатюри: розмір і пропорції довільні.
  if (!png) {
    const source = await handPlaced(paths.outDir);
    if (source) {
      ctx.log(`беру покладене руками: ${path.basename(source)}`);
      const made = await installCustomThumb(paths.outDir, source, ctx.signal);
      png = made.png;
      jpg = made.jpg;
    }
  }

  if (!png) {
    ctx.setArtifacts({
      ...text,
      manual: true,
      custom: true,
      candidates: [],
      pick: 0,
      path: null,
      jpg: null,
      suggestions: [],
      dir: paths.outDir,
    });
    throw new NeedsInput(
      `ручний режим — вставте свою картинку в панелі кроку або покладіть її у ${paths.outDir}`,
    );
  }

  // JPEG поруч потрібен не для краси: PNG 1280×720 із фотофоном не завжди
  // влазить у дозволені YouTube два мегабайти.
  if (!jpg) {
    await toJpeg(png, paths.jpg, 3, ctx.signal);
    jpg = paths.jpg;
  }

  ctx.patch({
    thumbTitle: text.title,
    thumbSubtitle: text.subtitle,
    thumbBadge: text.badge,
    thumbCandidates: [],
    thumbPick: 0,
    thumbPath: png,
    thumbJpg: jpg,
    thumbCustom: true,
    thumbStage: undefined,
    thumbNotes: undefined,
  });

  ctx.setArtifacts({
    ...text,
    manual: true,
    custom: true,
    candidates: [],
    pick: 0,
    path: png,
    jpg,
    suggestions: [],
    dir: paths.outDir,
  });

  ctx.progress({ done: 1, total: 1, message: "готово" });
  ctx.log(`своя мініатюра: ${png}`);
}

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
 *
 * У ручному режимі (`thumb_mode = manual`) не викликається ніхто: ні Клод, ні
 * Remotion. Крок дивиться в теку відео, і якщо картинки там ще немає — стає в
 * `awaiting_input` і чекає файл. Це навмисно єдиний крок мініатюри, який
 * проходиться при вичерпаному ліміті моделі: уся його робота — вписати готове
 * зображення в 1280×720 і покласти поруч jpeg для YouTube.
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

    const text: ThumbText = {
      title,
      subtitle: ctx.state.thumbSubtitle ?? null,
      badge: ctx.state.thumbBadge ?? null,
    };

    if (ctx.job.thumb_mode === "manual") return layManualThumb(ctx, paths, text);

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
