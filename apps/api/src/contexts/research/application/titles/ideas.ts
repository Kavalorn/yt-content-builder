import os from "node:os";
import type { TitleIdeas, TitleIdeasRef } from "@ycb/contracts";
import { modelFits, PROVIDER_IDS, PROVIDER_TITLES } from "@ycb/contracts";
import { AssistantBridge, LimitError } from "../../../assistant/public-api";
import {
  IDEAS,
  parseIdeas,
  refLines,
  refUseful,
  titlesPrompt,
  withAngles,
  type ReadRef,
  type RefLine,
  type TitleBasis,
} from "../../domain/titles/ideas";
import { readArticle, readVideo, youtubeId } from "../../infrastructure/news/article";
import { channelBasics } from "../channel-profile";
import { findModel, paidQuestion, type TextChoice } from "../model-gate";
import { knownVideo, nicheHits } from "../trends/board";

/**
 * Десять назв для нового відео — кнопкою біля поля «Назва».
 *
 * До кожної назви — кут: бриф, з якого пишеться сценарій. Без нього назва
 * обіцяла б одне, а сценарій, написаний зі старого опису, давав би інше: модель
 * сценарію назву бачить, але пише з брифу.
 *
 * Сервер читає референси сам, тим самим читачем, що й зміст новин (з тими ж
 * запобіжниками: лише публічні адреси, кожна переадресація перевіряється), і
 * віддає моделі текст. Модель — без інструментів і без задачі: вона нічого не
 * пише на диск і не ходить у мережу, а виклик не належить жодному відео.
 *
 * Модель та, що у формі стоїть на «Опис для YouTube»: назви — її робота й
 * далі, у картці публікації, і вибирати для тієї самої роботи другу модель в
 * іншому місці не було б за що.
 */

/** Відмова з кодом для HTTP: інтерфейс показує саме цей текст. */
export class TitleIdeasError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "TitleIdeasError";
  }
}

/** Скільки чекати модель: людина дивиться на кнопку. */
const MODEL_TIMEOUT_MS = 180_000;

/** Скільки вже запропонованих назв передавати, щоб «ще» не повторювалось. */
const AVOID_MAX = 40;

export type TitleIdeasInput = {
  owner: string;
  title?: unknown;
  description?: unknown;
  /** Рядки поля «Референси» — масивом або одним текстом. */
  refs?: unknown;
  /** Текст озвучки, коли його принесли готовим. */
  script?: unknown;
  provider?: unknown;
  model?: unknown;
  confirmPaid?: unknown;
  /** Уже запропоновані назви. */
  avoid?: unknown;
};

const text = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const lines = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : typeof value === "string" ? value.split(/\r?\n/) : [];

/** Модель із форми — перевірена так само, як при створенні задачі. */
async function usable(input: TitleIdeasInput) {
  const provider = PROVIDER_IDS.find((p) => p === input.provider);
  if (!provider) throw new TitleIdeasError(`невідомий провайдер: ${String(input.provider)}`, 400);
  const model = text(input.model, 200);
  if (!model) throw new TitleIdeasError("не вказано модель", 400);
  const choice: TextChoice = { provider, model };

  if (!AssistantBridge.catalog.isProviderReady(provider)) {
    throw new TitleIdeasError(
      `немає ключа ${PROVIDER_TITLES[provider]} — заведіть його в налаштуваннях або виберіть іншу модель`,
      409,
    );
  }
  const known = await findModel(choice);
  if (!known) throw new TitleIdeasError(`${provider} не знає моделі ${model}`, 400);
  const why = modelFits(known, "text");
  if (why) throw new TitleIdeasError(`${known.title} не годиться для назв: ${why}`, 400);
  if (known.confirm && input.confirmPaid !== true) throw new TitleIdeasError(paidQuestion(known), 409);
  return { choice, known };
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Один рядок референсів — прочитаний. Невдача — не відмова, а позначка при ньому. */
async function readRef(line: RefLine): Promise<ReadRef> {
  const base: ReadRef = { ...line, headline: null, text: null, video: null, failed: null };
  if (!line.url) return base;

  const id = youtubeId(line.url);
  if (id) {
    // Відео з нашої ж дошки трендів ми вже знаємо — разом із тим, як воно зайшло.
    const known = knownVideo(id);
    try {
      const page = await readVideo(id);
      return {
        ...base,
        headline: page.title,
        text: page.about,
        video: { channel: page.author ?? known?.channel ?? null, outlier: known?.outlier ?? null },
      };
    } catch (error) {
      return known
        ? { ...base, headline: known.title, video: { channel: known.channel, outlier: known.outlier } }
        : { ...base, failed: message(error) };
    }
  }

  try {
    const article = await readArticle(line.url);
    return { ...base, headline: article.title ?? null, text: article.text };
  } catch (error) {
    return { ...base, failed: message(error) };
  }
}

async function ask(prompt: string, choice: TextChoice) {
  try {
    return await AssistantBridge.calls.call(
      // Задачі ще немає: виклик не належить жодному відео й у його журнал не
      // лягає. Вид виклику — лише основа, яку вибір із форми перекриває цілком.
      { key: "publish", jobId: null, signal: new AbortController().signal, cost: () => {} },
      "title-ideas",
      null,
      {
        prompt,
        profile: "publish",
        override: { ...choice, effort: null },
        needs: "text",
        tools: "none",
        // Десять рядків — не та робота, де міркування окупають хвилину очікування.
        thinking: false,
        // Нейтральна тека: CLAUDE.md відео-аппи до назв стосунку не має.
        cwd: os.tmpdir(),
        timeoutMs: MODEL_TIMEOUT_MS,
      },
    );
  } catch (error) {
    const why = message(error);
    throw new TitleIdeasError(LimitError.matches(why) ? `ліміт моделі — ${why}` : `модель не відповіла: ${why}`, 502);
  }
}

export async function titleIdeas(input: TitleIdeasInput): Promise<TitleIdeas> {
  const title = text(input.title, 300);
  const description = text(input.description, 4000);
  const script = text(input.script, 200_000);
  const refs = refLines(lines(input.refs));
  const avoid = lines(input.avoid)
    .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
    .slice(-AVOID_MAX);

  if (!title && !description && !script && refs.length === 0) {
    throw new TitleIdeasError("напишіть назву або додайте референси — нема з чого складати", 400);
  }

  const { choice, known } = await usable(input);

  // Готовий текст точніший за будь-які джерела: відео вже написане.
  const sources = script ? [] : await Promise.all(refs.map(readRef));
  const basis: TitleBasis = script ? "script" : sources.some(refUseful) ? "refs" : "title";
  if (basis === "title" && !title && !description) {
    throw new TitleIdeasError(
      "жодного референсу не вдалося прочитати, а назви й опису ще немає — нема з чого складати",
      502,
    );
  }

  const started = Date.now();
  const res = await ask(
    titlesPrompt({
      basis,
      title,
      description,
      refs: sources,
      script,
      channel: channelBasics(input.owner),
      hits: input.owner ? nicheHits(input.owner) : [],
      avoid,
    }),
    choice,
  );

  // Назва, яка вже стоїть у формі, і заголовки самих референсів — не пропозиція.
  const skip = [title, ...avoid, ...sources.flatMap((r) => (r.headline ? [r.headline] : []))];
  // Сценарій уже написаний — кут, навіть якщо модель його дописала, лягти нікуди.
  const ideas = parseIdeas(res.result, skip).map((idea) => (withAngles(basis) ? idea : { ...idea, angle: "" }));
  if (ideas.length < Math.min(3, IDEAS)) {
    throw new TitleIdeasError("модель відповіла не списком назв — спробуйте ще раз або іншою моделлю", 502);
  }

  return {
    ideas,
    basis,
    refs: sources.flatMap((r): TitleIdeasRef[] =>
      r.url ? [{ url: r.url, read: !r.failed, headline: r.headline, why: r.failed }] : [],
    ),
    provider: choice.provider,
    model: choice.model,
    modelTitle: known.title,
    durationMs: Date.now() - started,
  };
}
