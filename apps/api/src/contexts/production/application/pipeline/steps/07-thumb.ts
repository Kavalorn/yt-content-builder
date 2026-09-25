import { readdir } from "node:fs/promises";
import path from "node:path";
import { config } from "../../../../../platform/config";
import { addCost } from "../../../infrastructure/persistence/jobs.repository";
import { toJpeg } from "../../../../../platform/ffmpeg";
import {
  composeThumbConcepts,
  installCustomThumb,
  judgeThumbs,
  promotePick,
  quotedLines,
  styleRefs,
  thumbPaths,
  type ThumbComposition,
} from "../thumb";
import { MediaBridge, ThumbGeometry } from "../../../../media/public-api";
import { NeedsInput, type Step, type StepContext } from "../types";
import { exists, readText } from "../../../../../platform/files";

/** Імена, під якими картинку кладуть у теку руками, повз панель. */
const HAND_PLACED = /^(upload|manual)\.(png|jpe?g|webp)$/i;

async function firstOnDisk(candidates: (string | undefined)[]): Promise<string | null> {
  for (const p of candidates) {
    if (p && (await exists(p))) return p;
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
      // Варіанти для A/B-тесту приносять так само руками — і так само наперед.
      test: ctx.state.thumbTest ?? [],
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
    test: ctx.state.thumbTest ?? [],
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
 *
 * Поруч із головним Клод складає ще два концепти — для A/B-тесту в YouTube
 * Studio — і так само шукає придатний кадр для кожного. Концепти пишуться одним
 * зверненням і мусять відрізнятись гачком: той самий задум іншими словами тест
 * покаже нічиєю. Невдалий варіант лише зменшує набір; головний кадр від них не
 * залежить і обирається першим.
 */
async function autoThumb(ctx: StepContext, paths: ReturnType<typeof thumbPaths>): Promise<void> {
  const { rounds } = config.thumb.auto;
  const claude = { ...ctx, cost: (usd: number) => addCost(ctx.jobId, "thumb", usd) };

  let prompt = (ctx.state.thumbPrompt ?? "").trim();
  let top = ctx.state.thumbTop ?? "";
  let bottom = ctx.state.thumbBottom ?? "";

  /*
   * Варіанти для A/B-тесту — лише коли людина не відібрала їх сама: її вибір
   * кадрів переважує, як і її промпт.
   */
  const variants = Math.min(Math.max(Math.round(config.thumb.auto.variants ?? 3), 1), 3);
  const wantTests = variants > 1 && !ctx.state.thumbTest?.length;
  let extras: ThumbComposition[] = [];

  const brief = async (fixed: string | null) => ({
    title: ctx.job.title,
    description: ctx.job.description,
    excerpt: ctx.state.scriptPath
      ? (await readText(ctx.state.scriptPath).catch(() => "")).slice(0, 1500)
      : "",
    width: config.thumb.width,
    height: config.thumb.height,
    refs: await styleRefs(),
    concepts: wantTests ? variants : 1,
    fixed,
  });

  if (!prompt) {
    const [main, ...rest] = await composeThumbConcepts(claude, await brief(null));
    prompt = main!.prompt;
    top = main!.top;
    bottom = main!.bottom;
    extras = rest;
    ctx.patch({ thumbPrompt: prompt, thumbTop: top, thumbBottom: bottom });
    ctx.log(`текст мініатюри: «${top}» / «${bottom}»`);
  } else {
    if (!top && !bottom) {
      // Промпт написала людина. Рядки для звірки дістаємо з лапок — за тим
      // самим правилом, за яким їх ставить Клод; не вийшло — судимо за промптом.
      const [first, second] = quotedLines(prompt);
      top = first ?? "";
      bottom = second ?? "";
      if (top) ctx.log(`текст для звірки з промпта: «${top}»${bottom ? ` / «${bottom}»` : ""}`);
      else ctx.log("у промпті немає тексту в лапках — суджу кадри за самим промптом", "warn");
    }

    // Промпт людини лишається головним; Клод дописує до нього лише варіанти.
    // Не вийшло — тест буде без них, а головний кадр від цього не залежить.
    if (wantTests) {
      extras = await composeThumbConcepts(claude, await brief(prompt)).catch((error: unknown) => {
        if (ctx.signal?.aborted) throw error;
        ctx.log(`варіантів для A/B-тесту немає: ${String(error)}`, "warn");
        return [];
      });
    }
  }

  const series = { known: ctx.state.thumbCandidates ?? [] };
  const main = await hunt(ctx, paths, claude, { prompt, top, bottom }, series, "", (fixed) =>
    ctx.patch({ thumbPrompt: fixed }),
  );
  prompt = main.prompt;

  if (main.frame === null) {
    ctx.setArtifacts({
      prompt,
      top,
      bottom,
      candidates: series.known,
      pick: ctx.state.thumbPick ?? 0,
      test: ctx.state.thumbTest ?? [],
      path: ctx.state.thumbPath ?? null,
      jpg: ctx.state.thumbJpg ?? null,
      dir: paths.outDir,
      auto: true,
    });

    throw new NeedsInput(
      `за ${rounds} спроб (${series.known.length} кадрів) Клод не знайшов кадру без вад у тексті — ` +
        "оберіть самі в панелі кроку або перезапустіть його",
    );
  }

  const pick = series.known.indexOf(main.frame);
  const { png, jpg } = await promotePick(paths.outDir, main.frame, ctx.signal);
  ctx.patch({ thumbPick: pick, thumbPath: png, thumbJpg: jpg, thumbCustom: false });
  ctx.log(`Клод узяв кадр ${pick + 1} з ${series.known.length}: ${main.verdict}`);

  const { test, concepts } = await huntExtras(ctx, paths, claude, extras, series);
  const kept = wantTests ? test : (ctx.state.thumbTest ?? []);
  if (wantTests) ctx.patch({ thumbTest: kept });

  ctx.setArtifacts({
    prompt,
    top,
    bottom,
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

/** Що вийшло з концепту: придатний кадр або нічого — і чому. */
type Hunt = { frame: string | null; verdict: string; prompt: string; rounds: number };

/**
 * Пачки кадрів за одним концептом, поки Клод не знайде придатний.
 *
 * Цикл простий: пачка кадрів → Клод дивиться всю пачку → або бере придатний,
 * або каже, що зіпсовано, і йде наступна пачка. Промпт міняється лише тоді,
 * коли Клод бачить причину саме в ньому; інакше наступна пачка йде тим самим
 * промптом з іншими зернами.
 *
 * Серія спільна для всіх концептів: людина потім бачить у панелі всі кадри, і
 * вибір із них лишається за нею.
 */
async function hunt(
  ctx: StepContext,
  paths: ReturnType<typeof thumbPaths>,
  claude: Parameters<typeof judgeThumbs>[0],
  concept: ThumbComposition,
  series: { known: string[] },
  label: string,
  onFix?: (prompt: string) => void,
): Promise<Hunt> {
  const { batch, rounds } = config.thumb.auto;
  let prompt = concept.prompt;
  let verdict = "";

  for (let round = 1; round <= rounds; round++) {
    const { paths: fresh } = await MediaBridge.thumbs.generate(ctx, {
      outDir: paths.outDir,
      prompt,
      seeds: ThumbGeometry.randomSeeds(batch),
    });

    series.known = [...series.known, ...fresh];
    ctx.patch({ thumbCandidates: series.known });

    const judged = await judgeThumbs(claude, {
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

/**
 * Варіанти B і C для A/B-тесту — після головного кадру й не замість нього.
 *
 * Головний уже обрано й записано, тож невдача тут — не падіння кроку, а тест
 * без цього варіанта: зіпсований напис на запасному кадрі гірший за його
 * відсутність. Падає лише зупинка людиною — її треба поважати й тут.
 */
async function huntExtras(
  ctx: StepContext,
  paths: ReturnType<typeof thumbPaths>,
  claude: Parameters<typeof judgeThumbs>[0],
  extras: ThumbComposition[],
  series: { known: string[] },
): Promise<{
  test: string[];
  concepts: (ThumbComposition & { letter: string; frame: string | null; verdict: string })[];
}> {
  const test: string[] = [];
  const concepts: (ThumbComposition & { letter: string; frame: string | null; verdict: string })[] = [];

  for (const [i, extra] of extras.entries()) {
    const letter = "BC"[i];
    if (!letter) break;
    ctx.log(`варіант ${letter} для A/B-тесту: «${extra.top}» / «${extra.bottom}»`);

    try {
      const found = await hunt(ctx, paths, claude, extra, series, `${letter}: `);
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
    return Boolean(p && (await exists(p)));
  },

  async run(ctx) {
    const slug = ctx.job.slug;
    if (!slug) throw new Error("немає slug — крок 1 не завершився");

    const paths = thumbPaths(ctx.app, slug);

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
        test: ctx.state.thumbTest ?? [],
        path: ctx.state.thumbPath ?? null,
        jpg: ctx.state.thumbJpg ?? null,
        dir: paths.outDir,
      });
      throw new NeedsInput("впишіть промпт мініатюри в панелі кроку — англійською");
    }

    const count = Math.min(Math.max(ctx.state.thumbCount ?? config.thumb.count, 1), 24);

    const { paths: fresh } = await MediaBridge.thumbs.generate(ctx, {
      outDir: paths.outDir,
      prompt,
      seeds: ThumbGeometry.randomSeeds(count),
    });

    // Кадри минулих прогонів лишаються на вибір: серія — це весь набір, а не
    // остання пачка. Зерна випадкові, тож і файли не затираються.
    const candidates = [...known, ...fresh];
    const pick = Math.min(Math.max(ctx.state.thumbPick ?? 0, 0), candidates.length - 1);
    const { png, jpg } = await promotePick(paths.outDir, candidates[pick]!, ctx.signal);
    // Кадри тесту переживають догенерацію: серія лише доростає. Обраний — це A.
    const test = (ctx.state.thumbTest ?? []).filter((file) => file !== candidates[pick]);

    ctx.patch({
      thumbCandidates: candidates,
      thumbPick: pick,
      thumbTest: test,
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
      test,
      path: png,
      jpg,
      dir: paths.outDir,
    });

    ctx.log(`${fresh.length} кадрів дороблено, всього ${candidates.length}; обрано ${pick + 1}`);
  },
};
