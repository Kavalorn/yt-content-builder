import { copyFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { myVideo } from "../config";
import { toJpeg, toThumbPng } from "../runners/ffmpeg";
import { run } from "../runners/proc";
import { remotionEnv } from "../temp";
import { thumbDesignPrompt, thumbTitlesPrompt, type ThumbBrief } from "../prompts/thumb";
import { callClaude, type ClaudeCtx } from "./claude";
import type { Progress, StepContext } from "./types";

/**
 * Мініатюра: її малює Remotion, а композицію пише Клод.
 *
 * Дифузійної моделі тут немає навмисно. Літери вона не вміє — кирилицю поготів,
 * — а фон від неї доводилось затемнювати, щоб текст поверх нього хоч якось
 * читався; виходило, що половину картинки ми ховаємо. Мініатюра, намальована
 * кодом, читається на будь-якому екрані, редагується за секунди й користується
 * тими самими компонентами й палітрою, що й саме відео.
 *
 * Клод тут у тій самій ролі, що й на кроці сцен: пише композицію, реєструє її в
 * `Root.tsx` і ганяє лінт. Ми після нього рендеримо кадри й дивимось.
 */

/**
 * Що потрібно цим функціям від того, хто їх кличе.
 *
 * Крок дає це зі свого контексту, сторінка тестів — зі свого верстака. Саме
 * тому пісочниця робить те саме, що конвеєр, а не схоже на нього.
 */
export type ThumbRunCtx = {
  log: (message: string, level?: "info" | "warn" | "error" | "debug") => void;
  progress: (p: Progress) => void;
  signal?: AbortSignal;
};

/**
 * Шлях, яким файл адресується всередині Remotion, — від `public/` і через
 * прямі слеші. `staticFile()` не бачить нічого поза цією текою.
 */
export function staticOf(file: string): string {
  const from = path.join(myVideo.root, "public");
  return path.relative(from, file).split(path.sep).join("/");
}

export function thumbPaths(slug: string) {
  return {
    /** Кадри з відео, скопійовані під `public/`, — сировина для фону. */
    assetDir: path.join(myVideo.root, "public", "thumb", slug),
    outDir: path.join(myVideo.out, "thumbs", slug),
    component: path.join(myVideo.src, slug, "Thumb.tsx"),
    png: path.join(myVideo.out, "thumbs", slug, "thumb.png"),
    jpg: path.join(myVideo.out, "thumbs", slug, "thumb.jpg"),
  };
}

/**
 * Назва відео → заголовок мініатюри.
 *
 * Назви бувають довгі — «Suno vs Udio vs MiniMax: The Honest Audio Engineer's
 * Breakdown», — а в стрічці мініатюру показують завширшки сто шістдесят вісім
 * пікселів, і дев'ять слів там перетворюються на сірий шум. Повна назва все
 * одно надрукована поруч із мініатюрою, тож повторювати її немає сенсу.
 *
 * Ріжемо по природній межі: те, що до двокрапки чи тире, зазвичай і є обіцянка,
 * а решта — уточнення. Далі — не більше п'яти слів і не довше тридцяти чотирьох
 * символів, по межі слова.
 */
export function headline(title: string): string {
  const head = title.split(/\s*[:—–|]\s*/)[0]?.trim() || title.trim();

  const words = head.split(/\s+/).slice(0, 5);

  while (words.join(" ").length > 34 && words.length > 1) words.pop();

  // Обрізаний по межі заголовок часто закінчується прийменником — «розсипається
  // на». Коротке службове слово в кінці не несе нічого, крім відчуття обриву.
  while (words.length > 1) {
    const last = words[words.length - 1]!;
    if (last.length > 3 || last !== last.toLowerCase()) break;
    words.pop();
  }

  return words.join(" ");
}

/** Ідентифікатор `<Still>`: композиція відео плюс префікс. */
export const thumbCompositionId = (compositionId: string) => `Thumb${compositionId}`;

/**
 * Кадри готового відео — у `public/`.
 *
 * Крок сцен уже відрендерив по кадру на акт, але вони лежать в `out/`, куди
 * `staticFile()` не дивиться. Копія дає Клоду справжні кадри цього відео як
 * матеріал для фону — краще за будь-яку згенеровану картинку, бо це буквально
 * те, що людина побачить, натиснувши на мініатюру.
 */
export async function publishStills(slug: string, limit = 6): Promise<string[]> {
  const paths = thumbPaths(slug);
  const from = path.join(myVideo.out, "stills", slug);

  let entries: string[];
  try {
    entries = (await readdir(from)).filter((n) => /\.(png|jpe?g)$/i.test(n)).slice(0, limit);
  } catch {
    return [];
  }

  await mkdir(paths.assetDir, { recursive: true });

  const copied: string[] = [];
  for (const name of entries) {
    const target = path.join(paths.assetDir, name);
    await copyFile(path.join(from, name), target);
    copied.push(target);
  }
  return copied;
}

/** Логотипи, які вже лежать у теці цього відео. */
export async function availableLogos(videoDir: string): Promise<string[]> {
  const dir = path.join(myVideo.root, "public", "resources", videoDir, "logos");
  try {
    return (await readdir(dir))
      .filter((n) => /\.(svg|png)$/i.test(n))
      .map((n) => `staticFile("resources/${videoDir}/logos/${n}")`);
  } catch {
    return [];
  }
}

/** Композицію пише Клод — так само, як сцени. */
export async function designThumb(
  ctx: ClaudeCtx & ThumbRunCtx,
  brief: ThumbBrief,
): Promise<void> {
  ctx.log("малюю композицію мініатюри");
  if (brief.notes) ctx.log(`побажання: ${brief.notes}`);
  ctx.progress({ done: 0, total: 1, message: "Клод малює" });

  await callClaude(ctx, "thumb", null, {
    prompt: thumbDesignPrompt(brief),
    profile: "thumb",
    cwd: myVideo.root,
    onTool: (name, input) => {
      const f = input as { file_path?: string } | undefined;
      if ((name === "Write" || name === "Edit") && f?.file_path) {
        ctx.log(`${name}: ${path.basename(f.file_path)}`, "debug");
      }
    },
  });
}

export type Composition = {
  title: string;
  subtitle: string | null;
  badge: string | null;
};

/**
 * Кадри варіантів.
 *
 * Props передаються файлом, а не рядком. Це не обережність, а вимога: заголовок
 * кирилицею з пробілами через cmd.exe не доїжджає, і сам CLI у своїй помилці
 * радить саме файл.
 */
export async function renderVariants(
  ctx: ThumbRunCtx,
  input: { outDir: string; compositionId: string; text: Composition; variants: number },
): Promise<string[]> {
  const { outDir, compositionId, text, variants } = input;
  await mkdir(outDir, { recursive: true });

  const candidates: string[] = [];

  for (let i = 0; i < variants; i++) {
    const propsFile = path.join(outDir, `props-${i + 1}.json`);
    const out = path.join(outDir, `cand-${i + 1}.png`);

    await Bun.write(
      propsFile,
      JSON.stringify({
        title: text.title,
        subtitle: text.subtitle,
        background: null,
        accent: "#15F2D6",
        badge: text.badge,
        logo: true,
        variant: i,
      }),
    );

    const res = await run(
      "npx",
      ["remotion", "still", compositionId, out, `--props=${propsFile}`, "--log=error"],
      {
        cwd: myVideo.root,
        env: remotionEnv(),
        shell: true,
        signal: ctx.signal,
        timeoutMs: 600_000,
      },
    );

    if (res.code !== 0) {
      const tail = res.stderr.trim().split("\n").slice(-20).join("\n");
      throw new Error(`варіант ${i + 1} не рендериться:\n${tail}`);
    }

    candidates.push(out);
    ctx.progress({ done: i + 1, total: variants, message: `кадр ${i + 1}/${variants}` });
  }

  return candidates;
}

/**
 * Обраний кандидат стає мініатюрою.
 *
 * JPEG поруч із PNG потрібен не для краси: YouTube не приймає файл важчий за
 * два мегабайти, а PNG 1280×720 туди не завжди влазить.
 */
export async function promotePick(
  outDir: string,
  candidate: string,
  signal?: AbortSignal,
): Promise<{ png: string; jpg: string }> {
  const png = path.join(outDir, "thumb.png");
  const jpg = path.join(outDir, "thumb.jpg");
  await copyFile(candidate, png);
  await toJpeg(png, jpg, 3, signal);
  return { png, jpg };
}

/**
 * Своя мініатюра замість намальованої.
 *
 * Іноді картинка вже є — зроблена руками, взята з обкладинки, намальована в
 * редакторі. Крок не має бути єдиним входом: він лише один зі способів
 * отримати той самий `thumb.png`, і решта пайплайну про різницю не знає.
 */
export async function installCustomThumb(
  outDir: string,
  source: string,
  signal?: AbortSignal,
): Promise<{ png: string; jpg: string }> {
  await mkdir(outDir, { recursive: true });

  const png = path.join(outDir, "thumb.png");
  const jpg = path.join(outDir, "thumb.jpg");

  await toThumbPng(source, png, signal);
  await toJpeg(png, jpg, 3, signal);

  return { png, jpg };
}

/**
 * Три варіанти заголовка від моделі.
 *
 * Викликається на вимогу, з панелі кроку, а не в прогоні: типово мініатюра бере
 * назву задачі, і платити за виклик щоразу немає за що. Порожня відповідь не
 * помилка — панель просто не покаже підказок.
 */
export async function suggestTitles(
  ctx: ClaudeCtx,
  brief: { title: string; description: string; scriptPath?: string; current: string },
): Promise<string[]> {
  const excerpt = brief.scriptPath
    ? (await Bun.file(brief.scriptPath).text().catch(() => "")).slice(0, 2000)
    : "";

  const res = await callClaude(ctx, "thumb-titles", null, {
    prompt: thumbTitlesPrompt({
      title: brief.title,
      description: brief.description,
      excerpt,
      current: brief.current,
    }),
    profile: "thumb",
    cwd: myVideo.root,
    // Доступ до диска не потрібен: усе, що треба, вже в промпті.
    allowedTools: [],
    timeoutMs: 300_000,
  });

  // Модель майже завжди додає щось поза масивом — беремо перший масив у тексті
  // й терпимо решту, замість того щоб валити панель через зайвий абзац.
  const match = /\[[\s\S]*\]/.exec(res.result);
  if (!match) return [];

  try {
    const parsed: unknown = JSON.parse(match[0]);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      .map((s) => s.trim())
      .slice(0, 3);
  } catch {
    return [];
  }
}

export type { StepContext };
