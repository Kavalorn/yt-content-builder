import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { config, thumbRefsDir } from "../../../../platform/config";
import { listThumbRefs } from "../../../library/public-api";
import {
  thumbComposePrompt,
  thumbJudgePrompt,
  type JudgeBrief,
  type ThumbBrief,
} from "../prompts/thumb";
import { toJpeg, toThumbPng } from "../../../../platform/ffmpeg";
import {
  generateThumbs,
  imageTokens,
  randomSeeds,
  snapTo16,
  type ThumbRunCtx,
} from "../../../media/public-api";
import { callModel, dialectFor, type CallCtx } from "../../../assistant/public-api";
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

/** Куди лягають кадри мініатюри — в `out/` тієї аппи, де робиться відео. */
export function thumbPaths(app: { out: string }, slug: string) {
  return {
    outDir: path.join(app.out, "thumbs", slug),
    png: path.join(app.out, "thumbs", slug, "thumb.png"),
    jpg: path.join(app.out, "thumbs", slug, "thumb.jpg"),
  };
}

/** Виклик моделі з кроку мініатюри: з теки аппи, щоб перед очима була її конституція. */
type ThumbCallCtx = CallCtx & ThumbRunCtx & { app: { root: string } };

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
  ctx: ThumbCallCtx,
  brief: ThumbBrief,
): Promise<ThumbComposition> {
  ctx.log("Клод складає промпт мініатюри");
  if (brief.refs.length) ctx.log(`еталони стилю: ${brief.refs.length}`, "debug");
  else ctx.log(`теку еталонів ${thumbRefsDir} не знайдено — стиль тільки словами`, "warn");

  const res = await callModel(ctx, "thumb-compose", null, {
    prompt: thumbComposePrompt(brief, dialectFor(ctx.jobId, "thumb")),
    profile: "thumb",
    needs: "vision",
    cwd: ctx.app.root,
    // Читання — щоб відкрити еталони. Більше нічого писати чи запускати не треба.
    tools: "read-only",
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
  ctx: ThumbCallCtx,
  brief: JudgeBrief,
): Promise<ThumbVerdict> {
  ctx.log(`Клод дивиться ${brief.files.length} кадрів пачки ${brief.round}/${brief.rounds}`);

  const res = await callModel(ctx, "thumb-judge", null, {
    prompt: thumbJudgePrompt(brief, dialectFor(ctx.jobId, "thumb")),
    profile: "thumb",
    needs: "vision",
    cwd: ctx.app.root,
    tools: "read-only",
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
