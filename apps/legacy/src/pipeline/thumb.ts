import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { config, videoApp, thumbRefsDir } from "../config";
import { listThumbRefs } from "../catalog/thumb-refs";
import {
  thumbComposePrompt,
  thumbJudgePrompt,
  type JudgeBrief,
  type ThumbBrief,
} from "../prompts/thumb";
import { toJpeg, toThumbPng } from "../runners/ffmpeg";
import { ProcError } from "../runners/proc";
import { callService } from "../runners/service";
import { callClaude, type ClaudeCtx } from "./claude";
import type { Progress, StepContext } from "./types";

/**
 * Мініатюра: серію кадрів малює Krea 2 Turbo, придатний обирає людина.
 *
 * До цього тут стояв Remotion: композицію писав Клод, кадр малював код. Причина
 * була одна — дифузійні моделі не вміли літер, і напис доводилось наносити
 * поверх. Krea 2 Turbo їх уміє, і мальована мініатюра втратила сенс: вона все
 * одно виглядала як слайд, а не як кадр.
 *
 * Але вміє не щоразу. Той самий промпт на сусідніх зернах дає то чистий напис,
 * то зайву літеру в слові — і виправити це нічим, крім ще однієї спроби. Тому
 * крок робить не один кадр, а серію, і показує її всю: людина дивиться, де
 * текст вийшов, і тицяє в нього. Це не запасний вихід, а основний спосіб
 * роботи, і саме тому серію можна доганяти новими кадрами скільки завгодно.
 *
 * Промпт пише людина, англійською. Автоматичного складання тут немає навмисно:
 * напис на мініатюрі — це те єдине, що модель мусить відтворити буквально, і
 * переказувати його через ще одну модель означало б отримати назад не той
 * текст, який просили.
 */

/** Що потрібно генерації від того, хто її кличе. */
export type ThumbRunCtx = {
  log: (message: string, level?: "info" | "warn" | "error" | "debug") => void;
  progress: (p: Progress) => void;
  signal?: AbortSignal;
};

/**
 * Скільки пікселів припадає на один токен зображення — по кожній осі.
 *
 * Число не наше: VAE стискає у вісім разів, а латенти пакуються в патчі 2×2,
 * тож ефективний крок сітки — шістнадцять пікселів. Із цього ростуть обидва
 * правила нижче: сторона мусить ділитись на 16 (інакше пайплайн сам округлить
 * угору й скаже про це попередженням), а ціна кадру рахується в токенах.
 */
const PIXELS_PER_TOKEN = 16;

/** Округлення сторони вгору до кратної 16 — те саме, що робить пайплайн усередині. */
export const snapTo16 = (px: number) =>
  Math.max(PIXELS_PER_TOKEN, Math.ceil(px / PIXELS_PER_TOKEN) * PIXELS_PER_TOKEN);

/**
 * Токени зображення: саме вони, а не пікселі, визначають час і памʼять.
 *
 * Тому всі співвідношення сторін біля мегапікселя коштують однаково — 1344×768
 * це ті самі 4032 токени, що 896×1152, — а 2048×2048 учетверо дорожчий за
 * 1024×1024. Показувати це число в пісочниці чесніше, ніж мовчати: вибір
 * розміру там і є вибором ціни.
 */
export const imageTokens = (width: number, height: number) =>
  (snapTo16(width) / PIXELS_PER_TOKEN) * (snapTo16(height) / PIXELS_PER_TOKEN);

export function thumbPaths(slug: string) {
  return {
    outDir: path.join(videoApp.out, "thumbs", slug),
    png: path.join(videoApp.out, "thumbs", slug, "thumb.png"),
    jpg: path.join(videoApp.out, "thumbs", slug, "thumb.jpg"),
  };
}

/**
 * Випадкове зерно на кадр.
 *
 * Послідовні 0,1,2… виглядали розумно, поки не з'ясувалось, що сусідні зерна
 * дають сусідній шум, а від нього — схожі кадри: серія з шести показувала не
 * шість спроб, а одну ідею шість разів. Тому зерна беруться навмання з усього
 * діапазону, а не підряд. Він 32-бітний — той самий, що в ноутбуці
 * (`torch.seed() % 2**32`).
 *
 * Заразом це прибрало лічильник: два випадкові зерна не збігаються практично
 * ніколи, тож імена файлів унікальні самі собою, і «згенерувати ще» просто
 * дописує серію, нічого не затираючи.
 */
export const randomSeeds = (count: number): number[] =>
  Array.from({ length: count }, () => Math.floor(Math.random() * 0xffffffff));

/**
 * Серія кадрів за одним промптом.
 *
 * Сервіс `apps/thumbs` тримає модель між серіями, і це не оптимізація, а умова.
 * Ваги вантажаться півтори хвилини, перший кадр після завантаження йде вісім,
 * кожен наступний — сорок п'ять секунд; процес на кадр перетворив би шість
 * кадрів на годину.
 *
 * `onFrame` кличеться на кожен готовий кадр, а не в кінці. Серія з шести іде
 * хвилин десять, і показувати весь цей час порожньо, маючи на диску три готові
 * картинки, немає причин.
 */
export async function generateThumbs(
  ctx: ThumbRunCtx,
  input: {
    outDir: string;
    prompt: string;
    /** Зерна серії — по одному на кадр. */
    seeds: number[];
    /** Префікс імен файлів; за замовчуванням — кандидати задачі. */
    name?: string;
    /** Розмір кадру. Порожньо — той, що в конфігу (мініатюра YouTube). */
    width?: number;
    height?: number;
    /** Кадр готовий і лежить на диску. */
    onFrame?: (path: string, seed: number) => void;
  },
): Promise<{ paths: string[]; seeds: number[] }> {
  const { outDir, prompt, seeds } = input;
  const count = seeds.length;
  const width = snapTo16(input.width ?? config.thumb.width);
  const height = snapTo16(input.height ?? config.thumb.height);
  await mkdir(outDir, { recursive: true });

  ctx.log(`промпт: ${prompt}`);
  ctx.log(`${width}×${height}, ${imageTokens(width, height)} токенів на кадр`, "debug");
  // `count + 1`: завантаження ваг — теж крок, і довший за половину серії. Це той
  // самий підсумок, яким рахує обгортка, — інакше смужка стрибала б назад.
  ctx.progress({ done: 0, total: count + 1, message: "завантажую модель" });

  // Обгортка каже про свої помилки подією `error`; сюди долітає те, чого вона
  // сказати не встигла. Головний такий випадок — обрив без жодного повідомлення
  // на завантаженні ваг: трансформер лежить трьома шардами по ~9 ГіБ, вони
  // читаються підряд, і коли пам'яті на другий не вистачає, safetensors не
  // перевіряє невдале відображення файлу, а просто падає. У журнал кроку при
  // цьому потрапляв хвіст stderr — тобто попередження diffusers, які до справи
  // не стосуються взагалі.
  let spoke = false;

  const call = () =>
    callService<{ paths: string[]; seeds: number[] }>(
      "thumbs",
      "generate",
      {
        prompt,
        out_dir: outDir,
        seeds,
        name: input.name ?? "cand",
        width,
        height,
        steps: config.thumb.steps,
      },
      {
        signal: ctx.signal,
        // Ваги вантажаться довго, перший кадр — ще довше; година з запасом.
        timeoutMs: 3_600_000,
        onEvent: (e) => {
          if (e.event === "log") ctx.log(String(e.message), (e.level as "info") ?? "info");
          // Обгортка заговорила — далі її слово головніше за наш здогад.
          if (e.event === "error" || e.event === "artifact") spoke = true;
          if (e.event === "artifact" && e.key === "candidate") {
            const frame = e as { path: string; seed?: number };
            input.onFrame?.(String(frame.path), Number(frame.seed ?? 0));
          }
          if (e.event === "progress") {
            ctx.progress({
              done: Number(e.done),
              total: Number(e.total),
              etaSec: (e.eta_sec as number | undefined) ?? undefined,
              message: e.message as string | undefined,
            });
          }
        },
        onLine: (line, stream) => {
          // diffusers пише смужку прогресу й попередження про квантизацію в stderr;
          // у стрічку кроку з цього варте уваги лише справжнє попередження.
          if (stream === "stderr" && !/Warning|WARNING|Error|ERROR/.test(line)) return;
          const t = line.trim();
          if (!t) return;
          // `ThumbMaker` друкує шлях кожного збереженого кадру своїм `print()`.
          // Обгортка вже сказала про цей кадр рядком «кадр 2/6 за 47 с → …», тож
          // сирий шлях поруч — це той самий факт удруге.
          if (stream === "stdout" && /\.png$/i.test(t)) return;
          ctx.log(t, stream === "stderr" ? "warn" : "debug");
        },
      },
    );

  let result: { paths: string[]; seeds: number[] };
  try {
    result = await call();
  } catch (error) {
    // Обрив на вимогу людини — не аварія: процес убитий навмисно, і пояснювати
    // його браком пам'яті було б відвертою неправдою.
    // Код -1 — сервіс помер посеред задачі; живий сервіс (-2), зайнятий (409) чи
    // невдалий старт мають власне пояснення, і підміняти його не можна.
    if (ctx.signal?.aborted || spoke || !(error instanceof ProcError) || error.code !== -1) {
      throw error;
    }
    throw new Error(
      `модель обірвалась мовчки на завантаженні ваг (код ${error.code}). ` +
        "Найімовірніша причина — оперативна пам'ять: трансформер вантажиться трьома " +
        "шардами по ~9 ГіБ підряд, і вільними має лишатись хоча б 20 ГБ.",
    );
  }

  return { paths: result.paths, seeds: result.seeds };
}

/**
 * Еталони стилю — ті з них, що справді йдуть у промпт.
 *
 * Порожня тека не помилка. Стиль тоді тримається лише словами промпта — гірше,
 * ніж із прикладами, але це не привід валити крок, який усе одно намалює кадр.
 */
export async function styleRefs(): Promise<string[]> {
  const refs = await listThumbRefs();
  return refs.filter((r) => r.used).map((r) => r.path);
}

/** Перший JSON-обʼєкт у відповіді: модель майже завжди додає щось поза ним. */
function firstObject<T>(text: string): T | null {
  const match = /\{[\s\S]*\}/.exec(text);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as T;
  } catch {
    return null;
  }
}

export type ThumbComposition = { top: string; bottom: string; prompt: string };

/**
 * Рядки тексту, витягнуті з готового промпта по лапках.
 *
 * Потрібно там, де промпт написала людина, а `top`/`bottom` у стані порожні:
 * суддя без еталона звіряв би кадр із порожнім рядком. Правило про лапки —
 * те саме, за яким промпт складає Клод, тож здогад тут не сліпий.
 */
export function quotedLines(prompt: string): string[] {
  return [...prompt.matchAll(/"([^"]{2,60})"/g)]
    .map((m) => m[1]!.trim())
    .filter((s) => /[A-Za-z]/.test(s));
}

/**
 * Промпт від Клода — для режиму `авто`, де писати його нема кому.
 *
 * Два рядки тексту повертаються окремо від промпта не для краси: саме за ними
 * потім звіряють кадр по літерах, і брати їх назад із промпта регуляркою
 * означало б виловлювати лапки з англійського абзацу.
 */
export async function composeThumbPrompt(
  ctx: ClaudeCtx & ThumbRunCtx,
  brief: ThumbBrief,
): Promise<ThumbComposition> {
  ctx.log("Клод складає промпт мініатюри");
  if (brief.refs.length) ctx.log(`еталони стилю: ${brief.refs.length}`, "debug");
  else ctx.log(`теку еталонів ${thumbRefsDir} не знайдено — стиль тільки словами`, "warn");

  const res = await callClaude(ctx, "thumb-compose", null, {
    prompt: thumbComposePrompt(brief),
    profile: "thumb",
    cwd: videoApp.root,
    // Read — щоб відкрити еталони. Більше нічого писати чи запускати не треба.
    allowedTools: ["Read"],
    timeoutMs: 600_000,
  });

  const parsed = firstObject<Partial<ThumbComposition>>(res.result);
  const prompt = parsed?.prompt?.trim();
  if (!prompt) throw new Error("Клод не віддав промпт мініатюри");

  return {
    top: (parsed?.top ?? "").trim(),
    bottom: (parsed?.bottom ?? "").trim(),
    prompt,
  };
}

export type ThumbVerdict = {
  /** Індекс придатного кадру в переданій пачці; `null` — жоден не годиться. */
  pick: number | null;
  reason: string;
  /** Виправлений промпт, якщо винен саме він. */
  promptFix: string | null;
};

/**
 * Клод дивиться на кадри й каже, чи вийшли літери.
 *
 * Відповідь навмисно звужена до індексу: «оціни якість» дало б абзац міркувань,
 * з якого автомату однаково довелося б діставати одне число. Порожній `pick`
 * означає рівно одне — цю пачку викидаємо.
 */
export async function judgeThumbs(
  ctx: ClaudeCtx & ThumbRunCtx,
  brief: JudgeBrief,
): Promise<ThumbVerdict> {
  ctx.log(`Клод дивиться ${brief.files.length} кадрів пачки ${brief.round}/${brief.rounds}`);

  const res = await callClaude(ctx, "thumb-judge", null, {
    prompt: thumbJudgePrompt(brief),
    profile: "thumb",
    cwd: videoApp.root,
    allowedTools: ["Read"],
    timeoutMs: 600_000,
  });

  const parsed = firstObject<Partial<ThumbVerdict>>(res.result);
  const pick =
    typeof parsed?.pick === "number" && parsed.pick >= 0 && parsed.pick < brief.files.length
      ? parsed.pick
      : null;

  return {
    pick,
    reason: (parsed?.reason ?? "").trim() || "без пояснення",
    promptFix: (parsed?.promptFix ?? null) || null,
  };
}

/**
 * Обраний кадр стає мініатюрою.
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
 * Своя мініатюра замість згенерованої.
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

export type { StepContext };
