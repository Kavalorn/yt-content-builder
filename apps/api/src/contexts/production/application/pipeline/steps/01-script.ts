import { mkdir } from "node:fs/promises";
import path from "node:path";
import { splitSources, SOURCES_MARK } from "../../../domain/parse/sources";
import { BLOCK_MARK, BLOCK_SPLIT } from "../../../domain/parse/timings";
import { refsOf } from "../../../domain/refs";
import { callService } from "../../../../media/public-api";
import { callModel, dialectFor } from "../../../../assistant/public-api";
import { scriptPrompt, type ScriptBrief } from "../../prompts/script";
import { assetsDir, videoDirName } from "../../../domain/naming";
import { ensureSlug, nextVideoNo } from "../../naming";
import type { Step, StepContext } from "../types";
import { exists, readText, writeFile } from "../../../../../platform/files";

/**
 * Крок 1: текст для озвучки. Один виклик Claude і жодного більше.
 *
 * Довжина перевіряється не на око, а тим самим чанкером, який потім різатиме
 * текст на озвучку: `tts /plan` вантажить пакет без моделі й за
 * секунду каже, скільки вийде чанків і скільки секунд аудіо. Промах не
 * переписується автоматично — це був би ще один виклик; він показується в
 * інтерфейсі, і рішення переписати приймає людина кнопкою «Переписати».
 *
 * У ручному режимі тексту не пише ніхто: він приходить готовим із форми, крок
 * лише кладе його на диск і міряє тим самим чанкером. Заміри тут потрібні не
 * менше, ніж моделі, — саме вони кажуть, у скільки хвилин озвучки виллється
 * вставлений текст, поки відеокарта ще вільна.
 */

type PlanCheck ={ chunks: number; chars: number; estimatedSec: number };

async function planCheck(
  ctx: StepContext,
  project: string,
  scriptPath: string,
): Promise<PlanCheck> {
  const res = await callService<{
    chunks: { id: number; chars: number }[];
    estimate: { chars: number; total: number };
  }>(
    "tts",
    "plan",
    { project, script: scriptPath },
    // Розбиття тексту моделі не чіпає — відеокарта тут не потрібна.
    { signal: ctx.signal, timeoutMs: 300_000, gpu: false },
  );

  return {
    chunks: res.chunks.length,
    chars: res.estimate.chars,
    estimatedSec: res.estimate.total,
  };
}

async function readBlocks(scriptPath: string): Promise<string[]> {
  const text = await readText(scriptPath);
  return text
    .split(BLOCK_SPLIT)
    .map((b) => b.trim())
    .filter(Boolean);
}

/**
 * Ручний текст — на диск.
 *
 * Файл на диску головніший за збережену копію: між прогонами його правлять
 * руками, і «Переписати» не повинно затирати ту правку тим, що колись вставили
 * у форму. Тому копія кладеться лише тоді, коли класти нема чого.
 */
async function layManualScript(ctx: StepContext, scriptPath: string): Promise<void> {
  const text = ctx.job.script_text.trim();
  if (await exists(scriptPath)) {
    const onDisk = (await readText(scriptPath)).trim();
    if (onDisk) {
      if (text && onDisk !== text) {
        ctx.log("на диску інший текст — беру його, а не вставлений у формі", "warn");
      } else {
        ctx.log("текст уже на диску");
      }
      return;
    }
  }

  if (!text) {
    throw new Error(
      `ручний режим, але тексту немає — вставте його у формі або покладіть ${scriptPath}`,
    );
  }

  await writeFile(scriptPath, `${text}\n`);
  ctx.log(`текст із форми: ${text.length} символів → ${scriptPath}`);
}

/**
 * Текст пише модель. Повертає те, що вона справді відкрила.
 *
 * Список джерел у промпті — це прохання, а не факт: сторінка могла не
 * віддатись, і без цього сліду різниця між «прочитано» і «вигадано» лишалась
 * би невидимою до перегляду відео.
 */
async function writeScript(ctx: StepContext, b: ScriptBrief): Promise<Set<string>> {
  const read = new Set<string>();
  const trace = (name: string, input: unknown) => {
    if (name !== "WebFetch" && name !== "WebSearch") return;
    const url = (input as { url?: string; query?: string } | undefined)?.url;
    const what = url ?? (input as { query?: string } | undefined)?.query;
    if (!what || read.has(what)) return;
    read.add(what);
    ctx.log(`${name === "WebFetch" ? "читаю" : "шукаю"}: ${what}`, "debug");
  };

  ctx.progress({ done: 0, total: 2, message: "пишу текст" });
  await callModel(ctx, "script", "script", {
    prompt: scriptPrompt(b, dialectFor(ctx.jobId, "script")),
    profile: "script",
    needs: "agent",
    // Писати текст на диск і читати джерела — рівно це, і нічого більше.
    tools: "coding",
    web: true,
    // З теки аппи каналу: там його конституція, і сценарій пишеться під неї.
    cwd: ctx.app.root,
    onTool: trace,
  });

  // Мовчазний недобір джерел: половина списку лишилась непрочитаною.
  const missed = b.refs.filter((r) => ![...read].some((u) => u.startsWith(r.url)));
  if (missed.length > 0) {
    ctx.log(
      `не відкрито ${missed.length} з ${b.refs.length} джерел: ${missed
        .map((r) => r.url)
        .join(", ")}`,
      "warn",
    );
  }

  return read;
}

export const scriptStep: Step = {
  key: "script",

  async isDone(ctx) {
    const p = ctx.state.scriptPath;
    return Boolean(p && (await exists(p)));
  },

  async run(ctx) {
    const manual = ctx.job.script_mode === "manual";
    const videoNo = ctx.state.videoNo ?? (await nextVideoNo());
    ctx.patch({ videoNo });

    // Ім'я відео рахується з назви, а не питається в моделі: окремий виклик
    // заради двох рядків не окупається жодною красою. Його могли завести й до
    // нас — наприклад, коли мініатюру принесли ще до першого прогону.
    if (!ctx.job.slug) {
      const slug = ensureSlug(ctx.job, videoDirName(videoNo));
      ctx.log(`slug: ${slug}, композиція: ${ctx.job.composition_id}`);
    }

    const refs = refsOf(ctx.job.refs_json);
    const b: ScriptBrief = {
      title: ctx.job.title,
      description: ctx.job.description,
      targetSec: ctx.job.target_sec,
      videoDir: videoDirName(videoNo),
      assetsDir: assetsDir(ctx.app, videoNo),
      refs,
    };
    const scriptPath = path.join(b.assetsDir, "script-en.md");
    const project = videoDirName(videoNo);

    await mkdir(b.assetsDir, { recursive: true });
    ctx.log(`відео ${project}, ціль ${ctx.job.target_sec} с`);

    // Які джерела модель справді відкрила; у ручному режимі — жодного, бо й
    // моделі не було.
    let opened = new Set<string>();
    if (manual) {
      ctx.progress({ done: 0, total: 2, message: "кладу текст" });
      await layManualScript(ctx, scriptPath);
    } else {
      if (refs.length > 0) ctx.log(`джерел: ${refs.length}`);
      opened = await writeScript(ctx, b);
    }

    if (!(await exists(scriptPath))) {
      throw new Error(
        manual ? `не вийшло покласти ${scriptPath}` : `claude не створив ${scriptPath}`,
      );
    }

    /*
     * Хвіст із джерелами — геть із файлу, і саме тут.
     *
     * Бот дописує в кінець сценарію рядок `SOURCES_JSON` і масив джерел. Далі
     * по конвеєру цей файл читають як начитку: міряють довжину, ріжуть на
     * чанки, промовляють уголос. Тобто пів кілобайта посилань стали б і
     * зайвими секундами в оцінці, і буквально прочитаними адресами в аудіо.
     *
     * Різати треба ДО заміру: `planCheck` рахує символи саме цього файлу, і
     * зрізаний після нього хвіст лишив би оцінку довшою за відео.
     *
     * Самі джерела не зникають — вони переїжджають у стан і звідти потрапляють
     * в опис під таймкодами. Це єдине місце, де вони комусь потрібні.
     */
    const raw = await readText(scriptPath);
    const tail = splitSources(raw);
    if (tail.found) {
      await writeFile(scriptPath, `${tail.script}
`);
      ctx.patch({ scriptSources: tail.sources.length ? tail.sources : undefined });

      if (tail.sources.length) {
        ctx.log(`джерел зі сценарію: ${tail.sources.length} — підуть в опис, не в озвучку`);
      } else {
        ctx.log(
          `хвіст ${SOURCES_MARK} зрізано, але джерела з нього не прочитались: ${tail.broken}`,
          "warn",
        );
      }
    }

    ctx.progress({ done: 1, total: 2, message: "міряю довжину" });
    const check = await planCheck(ctx, project, scriptPath);
    const deviation = Math.abs(check.estimatedSec - ctx.job.target_sec) / ctx.job.target_sec;
    ctx.log(
      `сценарій: ${check.chars} символів, ${check.chunks} чанків, ` +
        `~${Math.round(check.estimatedSec)} с (ціль ${ctx.job.target_sec} с, ` +
        `розбіжність ${(deviation * 100).toFixed(1)}%)`,
    );

    const blocks = await readBlocks(scriptPath);

    /*
     * Риски, що лишились у тексті.
     *
     * Межа блоку тепер `<--->`, а не три риски — саме тому, що три риски це
     * звичайна горизонтальна лінія в markdown і модель ставить їх між думками
     * сама собою. Раніше така лінія мовчки різала зайвий акт; тепер вона
     * мовчки їде в озвучку й буде прочитана вголос. Обидва наслідки тихі, тож
     * про них треба сказати вголос тут.
     */
    const strays = blocks.reduce(
      (count, block) => count + (block.match(/^[ 	]*-{2,}[ 	]*$/gm)?.length ?? 0),
      0,
    );
    if (strays > 0) {
      ctx.log(
        `${strays} рядк(ів) із самих рисок лишились у тексті — вони більше не ділять сценарій, ` +
          `а поїдуть в озвучку як є. Межа блоку — рядок ${BLOCK_MARK}`,
        "warn",
      );
    }

    const oversized = blocks.filter((x) => x.length > 3150).length;
    if (oversized > 0) {
      ctx.log(
        `${oversized} блок(ів) довші за 3150 символів — чанкер поділить їх, ` +
          `і акти вже не збігатимуться з блоками сценарію`,
        "warn",
      );
    }

    ctx.patch({
      scriptPath,
      scriptChars: check.chars,
      scriptBlocks: blocks.length,
      estimatedSec: check.estimatedSec,
    });

    ctx.setArtifacts({
      scriptPath,
      manual,
      // Джерела зі сценарію — не те саме, що `refs`: ті дала людина на вході,
      // а ці бот дописав у кінець тексту, і в описі під відео стануть саме вони.
      sources: tail.sources,
      refs: manual ? [] : refs,
      refsRead: manual ? [] : [...opened].filter((u) => refs.some((r) => u.startsWith(r.url))),
      chars: check.chars,
      blocks: blocks.length,
      chunks: check.chunks,
      estimatedSec: Math.round(check.estimatedSec),
      targetSec: ctx.job.target_sec,
      blockChars: blocks.map((x) => x.length),
    });

    ctx.progress({ done: 2, total: 2, message: "готово" });
  },
};
