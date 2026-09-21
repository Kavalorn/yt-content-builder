import { readdir } from "node:fs/promises";
import path from "node:path";
import { config } from "../../../../../platform/config";
import { addCost } from "../../../infrastructure/persistence/jobs.repository";
import { toJpeg } from "../../../../../platform/ffmpeg";
import {
  composeThumbPrompt,
  installCustomThumb,
  judgeThumbs,
  promotePick,
  quotedLines,
  styleRefs,
  thumbPaths,
} from "../thumb";
import { generateThumbs, randomSeeds } from "../../../../media/public-api";
import { NeedsInput, type Step, type StepContext } from "../types";
import { bfile } from "../../../../../platform/bunfile";

/** Імена, під якими картинку кладуть у теку руками, повз панель. */
const HAND_PLACED = /^(upload|manual)\.(png|jpe?g|webp)$/i;

async function firstOnDisk(candidates: (string | undefined)[]): Promise<string | null> {
  for (const p of candidates) {
    if (p && (await bfile(p).exists())) return p;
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
 * Ручна мініатюра: жодної генерації, лише файл.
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
      manual: true,
      custom: true,
      candidates: [],
      pick: 0,
      path: null,
      jpg: null,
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
    thumbCandidates: [],
    thumbPick: 0,
    thumbPath: png,
    thumbJpg: jpg,
    thumbCustom: true,
  });

  ctx.setArtifacts({
    manual: true,
    custom: true,
    candidates: [],
    pick: 0,
    path: png,
    jpg,
    dir: paths.outDir,
  });

  ctx.progress({ done: 1, total: 1, message: "готово" });
  ctx.log(`своя мініатюра: ${png}`);
}

/**
 * Мініатюра в режимі `авто`: усе робить Клод.
 *
 * Різниця з `підтвердити` не в тому, коли спинятись, а в тому, що дивитись на
 * кадр нема кому. Дифузійна модель малює літери добре, але не щоразу, і
 * автомат без очей рано чи пізно вивантажив би на канал «BREKAS» замість
 * «BREAKS». Тому Клод тут і за автора промпта, і за приймальника.
 *
 * Цикл простий: пачка кадрів → Клод дивиться всю пачку → або бере придатний,
 * або каже, що зіпсовано, і йде наступна пачка. Пачками, а не по одному, бо
 * ваги вантажаться 85 секунд на кожен ЗАПУСК процесу, а кадр у вже піднятій
 * моделі коштує від сорока п'яти секунд: перевірка по одному платила б за
 * завантаження стільки ж разів, скільки за самі кадри.
 *
 * Промпт, написаний людиною, переважує: якщо він уже є в стані, Клод його не
 * переписує, а лише перевіряє кадри. Людина, яка вписала промпт і перемкнула
 * крок в `авто`, просила саме цього.
 *
 * Спроби скінчились — крок не бере «найменш зіпсований», а стає й кличе людину.
 * Кадри при цьому лишаються всі: вибір із восьми поганих — теж вибір, і робити
 * його за людину, яка сказала «покличте мене», було б підміною.
 */
async function autoThumb(ctx: StepContext, paths: ReturnType<typeof thumbPaths>): Promise<void> {
  const { batch, rounds } = config.thumb.auto;
  const claude = { ...ctx, cost: (usd: number) => addCost(ctx.jobId, "thumb", usd) };

  let prompt = (ctx.state.thumbPrompt ?? "").trim();
  let top = ctx.state.thumbTop ?? "";
  let bottom = ctx.state.thumbBottom ?? "";

  if (!prompt) {
    const excerpt = ctx.state.scriptPath
      ? (await bfile(ctx.state.scriptPath).text().catch(() => "")).slice(0, 1500)
      : "";

    const made = await composeThumbPrompt(claude, {
      title: ctx.job.title,
      description: ctx.job.description,
      excerpt,
      width: config.thumb.width,
      height: config.thumb.height,
      refs: await styleRefs(),
    });

    prompt = made.prompt;
    top = made.top;
    bottom = made.bottom;
    ctx.patch({ thumbPrompt: prompt, thumbTop: top, thumbBottom: bottom });
    ctx.log(`текст мініатюри: «${top}» / «${bottom}»`);
  } else if (!top && !bottom) {
    // Промпт написала людина. Рядки для звірки дістаємо з лапок — за тим самим
    // правилом, за яким їх ставить Клод; не вийшло — судимо за промптом.
    const [first, second] = quotedLines(prompt);
    top = first ?? "";
    bottom = second ?? "";
    if (top) ctx.log(`текст для звірки з промпта: «${top}»${bottom ? ` / «${bottom}»` : ""}`);
    else ctx.log("у промпті немає тексту в лапках — суджу кадри за самим промптом", "warn");
  }

  let known = ctx.state.thumbCandidates ?? [];

  for (let round = 1; round <= rounds; round++) {
    const { paths: fresh } = await generateThumbs(ctx, {
      outDir: paths.outDir,
      prompt,
      seeds: randomSeeds(batch),
    });

    known = [...known, ...fresh];
    ctx.patch({ thumbCandidates: known, thumbPrompt: prompt });

    const verdict = await judgeThumbs(claude, {
      files: fresh,
      top: top || null,
      bottom: bottom || null,
      prompt,
      round,
      rounds,
    });

    if (verdict.pick !== null) {
      const chosen = fresh[verdict.pick]!;
      const pick = known.indexOf(chosen);
      const { png, jpg } = await promotePick(paths.outDir, chosen, ctx.signal);

      ctx.patch({ thumbPick: pick, thumbPath: png, thumbJpg: jpg, thumbCustom: false });
      ctx.setArtifacts({
        prompt,
        top,
        bottom,
        candidates: known,
        pick,
        path: png,
        jpg,
        dir: paths.outDir,
        auto: true,
        verdict: verdict.reason,
        rounds: round,
      });

      ctx.log(`Клод узяв кадр ${pick + 1} з ${known.length}: ${verdict.reason}`);
      return;
    }

    ctx.log(`пачка ${round}/${rounds} не пройшла: ${verdict.reason}`, "warn");

    // Промпт міняється лише тоді, коли Клод бачить причину саме в ньому; інакше
    // наступна пачка йде тим самим промптом з іншими зернами.
    if (verdict.promptFix && verdict.promptFix !== prompt) {
      prompt = verdict.promptFix;
      ctx.patch({ thumbPrompt: prompt });
      ctx.log("промпт виправлено — наступна пачка піде з ним");
    }
  }

  ctx.setArtifacts({
    prompt,
    top,
    bottom,
    candidates: known,
    pick: ctx.state.thumbPick ?? 0,
    path: ctx.state.thumbPath ?? null,
    jpg: ctx.state.thumbJpg ?? null,
    dir: paths.outDir,
    auto: true,
  });

  throw new NeedsInput(
    `за ${rounds} спроб (${known.length} кадрів) Клод не знайшов кадру без вад у тексті — ` +
      "оберіть самі в панелі кроку або перезапустіть його",
  );
}

/**
 * Крок 7: мініатюра.
 *
 * Серію кадрів малює Krea 2 Turbo за промптом, який написала людина. Крок
 * догенеровує серію й стає в `waiting` — далі панель дає перебрати кадри,
 * обрати придатний або замовити ще кілька зерен тим самим промптом.
 *
 * Промпту немає — крок стає в `awaiting_input` і чекає. Це навмисно не помилка
 * й не спроба скласти промпт самому: напис на мініатюрі має бути буквально
 * тим, який просили, а вигадати його за людину нема кому.
 *
 * У ручному режимі (`thumb_mode = manual`) генерації немає зовсім: крок
 * дивиться в теку відео й чекає файл. Уся його робота там — вписати готове
 * зображення в 1280×720 і покласти поруч jpeg для YouTube.
 *
 * Стоїть після рендеру, а не перед ним: до відео мініатюра нічого не додає,
 * зате тримала б багатогодинний конвеєр заради картинки.
 */
export const thumbStep: Step = {
  key: "thumb",

  async isDone(ctx) {
    const p = ctx.state.thumbPath;
    return Boolean(p && (await bfile(p).exists()));
  },

  async run(ctx) {
    const slug = ctx.job.slug;
    if (!slug) throw new Error("немає slug — крок 1 не завершився");

    const paths = thumbPaths(slug);

    if (ctx.job.thumb_mode === "manual") return layManualThumb(ctx, paths);

    // `Авто` — це не «швидше», а «нема кому дивитись»: там і промпт, і приймання
    // кадру бере на себе Клод. Див. `autoThumb`.
    if (ctx.mode === "auto") return autoThumb(ctx, paths);

    const prompt = (ctx.state.thumbPrompt ?? "").trim();
    const known = ctx.state.thumbCandidates ?? [];

    if (!prompt) {
      ctx.setArtifacts({
        prompt: "",
        candidates: known,
        pick: ctx.state.thumbPick ?? 0,
        path: ctx.state.thumbPath ?? null,
        jpg: ctx.state.thumbJpg ?? null,
        dir: paths.outDir,
      });
      throw new NeedsInput("впишіть промпт мініатюри в панелі кроку — англійською");
    }

    const count = Math.min(Math.max(ctx.state.thumbCount ?? config.thumb.count, 1), 24);

    const { paths: fresh } = await generateThumbs(ctx, {
      outDir: paths.outDir,
      prompt,
      seeds: randomSeeds(count),
    });

    // Кадри минулих прогонів лишаються на вибір: серія — це весь набір, а не
    // остання пачка. Зерна випадкові, тож і файли не затираються.
    const candidates = [...known, ...fresh];
    const pick = Math.min(Math.max(ctx.state.thumbPick ?? 0, 0), candidates.length - 1);
    const { png, jpg } = await promotePick(paths.outDir, candidates[pick]!, ctx.signal);

    ctx.patch({
      thumbCandidates: candidates,
      thumbPick: pick,
      thumbPath: png,
      thumbJpg: jpg,
      thumbCustom: false,
      // Прапорець одноразовий: наступний запуск бере число з конфігу знову.
      thumbCount: undefined,
    });

    ctx.setArtifacts({
      prompt,
      candidates,
      pick,
      path: png,
      jpg,
      dir: paths.outDir,
    });

    ctx.log(`${fresh.length} кадрів дороблено, всього ${candidates.length}; обрано ${pick + 1}`);
  },
};
