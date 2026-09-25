import os from "node:os";
import type { ModelInfo, StoryDigest, StoryFit, StorySummary, SummaryModel } from "@ycb/contracts";
import { PROVIDER_IDS, PROVIDER_TITLES } from "@ycb/contracts";
import { callModel, catalog, isLimit, providerReady, unfit } from "../../../assistant/public-api";
import { recentTitles } from "../../../analytics/public-api";
import { findChannel } from "../../../publishing/public-api";
import {
  fitPrompt,
  OWN_ENOUGH,
  parseFit,
  parseSummary,
  profileKey,
  profileUsable,
  summaryPrompt,
  withoutFit,
  type ChannelProfile,
  type SummaryChoice,
} from "../../domain/news/summary";
import { readArticle, readThread, type Article } from "../../infrastructure/news/article";
import { getSource, getStory, type StoryRow } from "../../infrastructure/news/store";
import {
  fitRow,
  fitRows,
  saveFit,
  saveSummary,
  savedSummaryModel,
  saveSummaryModel,
  summaryRow,
  summaryRows,
  type FitRow,
  type SummaryRow,
} from "../../infrastructure/news/summaries";
import { freshVideos } from "../../infrastructure/trends/store";

/**
 * Короткий зміст новини й те, наскільки вона пасує каналу, — з кнопки біля неї.
 *
 * Ланцюжок короткий: сервер скачує текст, модель пише кілька рядків і ставить
 * оцінку, усе лягає в базу. Модель тут без інструментів і без задачі: вона не
 * пише файлів і не бачить диска, а виклик не прив'язаний до жодного відео.
 *
 * Зміст спільний для всіх наших каналів — стаття одна. Оцінка своя в кожного:
 * коли готовий зміст відкривають у стрічці іншого каналу, статтю вдруге не
 * читаємо, а лише оцінюємо готовий зміст під цей канал — це вже дешево.
 */

/** Відмова з кодом для HTTP: інтерфейс показує саме цей текст. */
export class SummaryError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "SummaryError";
  }
}

/**
 * Скільки чекати модель.
 *
 * П'ять рядків пишуться за секунди, але безкоштовна модель OpenRouter буває
 * зайнята й відповідає не з першої спроби, а людина при цьому дивиться на
 * кнопку. Три хвилини — межа, після якої краще сказати «не вийшло».
 */
const MODEL_TIMEOUT_MS = 180_000;

/** Менше тексту — переказувати нема чого. */
const MIN_TEXT = 120;

/** Скільки назв ніші брати, коли власних відео замало. */
const AROUND = 12;

/** За який час відео ніші ще кажуть, про що вона зараз. */
const AROUND_DAYS = 30;

/**
 * Скільки викликів іде одночасно.
 *
 * Кожен виклик Claude — окремий процес на цій машині. Десять кнопок, натиснутих
 * підряд, не повинні підняти десять процесів поруч із кроком сцен: решта
 * чекає своєї черги.
 */
const PARALLEL = 2;

let active = 0;
const queue: (() => void)[] = [];

async function inTurn<T>(run: () => Promise<T>): Promise<T> {
  while (active >= PARALLEL) await new Promise<void>((resolve) => queue.push(resolve));
  active += 1;
  try {
    return await run();
  } finally {
    active -= 1;
    queue.shift()?.();
  }
}

/**
 * Те, що складається просто зараз: друга кнопка чекає на першу, а не кличе
 * модель ще раз. Ключ — канал і новина: оцінка в кожного каналу своя.
 */
const running = new Map<string, Promise<StoryDigest>>();

function summaryOf(row: SummaryRow): StorySummary {
  const parsed = parseSummary(row.text) ?? { gist: row.text.slice(0, 500), points: [] };
  return {
    gist: parsed.gist,
    points: parsed.points,
    basis: row.basis === "discussion" ? "discussion" : "article",
    sourceUrl: row.sourceUrl,
    provider: PROVIDER_IDS.find((p) => p === row.provider) ?? "anthropic",
    model: row.model,
    modelTitle: row.modelTitle,
    costUsd: row.costUsd,
    createdAt: row.createdAt,
  };
}

const fitOf = (row: FitRow): StoryFit => ({
  score: row.score,
  why: row.why,
  model: row.model,
  modelTitle: row.modelTitle,
  createdAt: row.createdAt,
});

/** Готові змісти новин сторінки — одним запитом. */
export function summariesOf(storyIds: string[]): Map<string, StorySummary> {
  return new Map(summaryRows(storyIds).map((row) => [row.storyId, summaryOf(row)]));
}

// ── канал ───────────────────────────────────────────────────────────────────

/**
 * Чим є канал — для оцінки. `null` разом із причиною — оцінювати нема з чим.
 *
 * Власні назви відео — головне мірило. У нового каналу їх ще немає, і тоді
 * тематику підказують свіжі відео ніші: найпомітніші з каналів, за якими він
 * стежить.
 */
function channelProfile(owner: string): { profile: ChannelProfile | null; note: string | null } {
  if (!owner) return { profile: null, note: "каналу немає — оцінювати нема під що" };
  const channel = findChannel(owner);
  if (!channel) return { profile: null, note: "каналу немає — оцінювати нема під що" };

  const own = recentTitles(owner);
  const around =
    own.length >= OWN_ENOUGH
      ? []
      : freshVideos(owner, Date.now() - AROUND_DAYS * 86_400_000)
          .filter((v) => !v.hidden)
          .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
          .slice(0, AROUND)
          .map((v) => v.title);

  const profile: ChannelProfile = { title: channel.title, niche: channel.settings.niche, own, around };
  return profileUsable(profile)
    ? { profile, note: null }
    : { profile: null, note: "ніша каналу не задана, а відео в нього ще немає — нема з чим звіряти" };
}

/** Оцінки сторінки стрічки — лише ті, що зроблені з нинішньою нішею каналу. */
export function fitsOf(owner: string, storyIds: string[]): Map<string, StoryFit> {
  const { profile } = channelProfile(owner);
  if (!profile) return new Map();
  return new Map(fitRows(owner, storyIds, profileKey(profile)).map((row) => [row.storyId, fitOf(row)]));
}

// ── модель ──────────────────────────────────────────────────────────────────

const findModel = async (choice: SummaryChoice): Promise<ModelInfo | null> =>
  (await catalog()).find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;

/** Модель, якою складаються змісти, — з назвою для людини. */
export async function summaryModel(): Promise<SummaryModel> {
  const choice = savedSummaryModel();
  const known = await findModel(choice);
  return { ...choice, title: known?.title ?? choice.model };
}

/**
 * Вибрати модель.
 *
 * Правила ті самі, що й у виборі моделі для відео: модель мусить існувати в
 * каталозі, уміти потрібне (тут — лише текст), а платна — приїхати з
 * підтвердженням. Перевірка на сервері, а не лише в панелі: вкладка, відкрита
 * зі вчора, не повинна вміти поставити платну модель повз питання.
 */
export async function setSummaryModel(input: {
  provider?: unknown;
  model?: unknown;
  confirmPaid?: unknown;
}): Promise<SummaryModel> {
  const provider = PROVIDER_IDS.find((p) => p === input.provider);
  if (!provider) throw new SummaryError(`невідомий провайдер: ${String(input.provider)}`, 400);

  const model = typeof input.model === "string" ? input.model.trim() : "";
  if (!model) throw new SummaryError("не вказано модель", 400);

  const known = await findModel({ provider, model });
  if (!known) throw new SummaryError(`${provider} не знає моделі ${model}`, 400);

  const why = unfit(known, "text");
  if (why) throw new SummaryError(`${known.title} не годиться для короткого змісту: ${why}`, 400);

  if (known.confirm && input.confirmPaid !== true) {
    throw new SummaryError(
      known.credits
        ? `${known.title} не входить у підписку: виклики списуються з usage credits — ` +
            `окремих грошей понад місячну плату. Підтвердьте вибір.`
        : `${known.title} — платна модель: $${known.price.input} за мільйон вхідних токенів ` +
            `і $${known.price.output} за вихідні. Підтвердьте вибір.`,
      409,
    );
  }

  saveSummaryModel({ provider, model });
  return { provider, model, title: known.title };
}

/** Обрана модель, перевірена перед викликом: є ключ і вона вміє текст. */
async function usableModel(): Promise<{ choice: SummaryChoice; known: ModelInfo | null }> {
  const choice = savedSummaryModel();
  if (choice.provider !== "anthropic" && !providerReady(choice.provider)) {
    throw new SummaryError(
      `немає ключа ${PROVIDER_TITLES[choice.provider]} — заведіть його в налаштуваннях або виберіть іншу модель`,
      409,
    );
  }
  const known = await findModel(choice);
  const why = known ? unfit(known, "text") : null;
  if (known && why) throw new SummaryError(`${known.title}: ${why} — виберіть іншу модель`, 409);
  return { choice, known };
}

/** Один виклик моделі без задачі, без інструментів і без міркувань. */
async function ask(prompt: string, label: string, choice: SummaryChoice): Promise<{ text: string; cost: number }> {
  try {
    const res = await callModel(
      // Задачі тут немає: виклик не належить жодному відео, і в книгу викликів
      // задач він не лягає — ціна лягає поруч із самим змістом. Вид виклику —
      // лише основа, яку вибір моделі перекриває повністю.
      { key: "publish", jobId: null, signal: new AbortController().signal, cost: () => {} },
      label,
      null,
      {
        prompt,
        profile: "publish",
        override: { ...choice, effort: null },
        needs: "text",
        tools: "none",
        // Переказ на п'ять рядків — не та робота, де міркування щось додають:
        // з ними Haiku думав над статтею хвилину, без них — секунди.
        thinking: false,
        // Нейтральна тека: Claude Code читає CLAUDE.md робочої теки як пам'ять,
        // а конституція відео-аппи до переказу новин стосунку не має.
        cwd: os.tmpdir(),
        timeoutMs: MODEL_TIMEOUT_MS,
      },
    );
    return { text: res.result, cost: res.costUsd };
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    throw new SummaryError(isLimit(text) ? `ліміт моделі — ${text}` : `модель не відповіла: ${text}`, 502);
  }
}

// ── складання ───────────────────────────────────────────────────────────────

/**
 * Текст, з якого складати зміст.
 *
 * Спершу сама стаття. Якщо сайт її не віддав — ботам, за пейволом, малює
 * JavaScript, — то обговорення на Hacker News чи Lobsters: там зазвичай
 * переказують суть у перших же коментарях. Коли немає й обговорення, людина
 * бачить, чому не вийшло, а не порожній зміст.
 */
async function gather(story: StoryRow): Promise<Article> {
  let failure: unknown = null;
  try {
    const article = await readArticle(story.url);
    if (article.text.length >= MIN_TEXT) return article;
  } catch (error) {
    failure = error;
  }

  if (story.discussion && story.discussion !== story.url) {
    try {
      const thread = await readThread(story.discussion);
      if (thread && thread.text.length >= MIN_TEXT) return thread;
    } catch {
      // Лишається перша відмова: вона про саму статтю, і саме її варто показати.
    }
  }

  const why = failure instanceof Error ? failure.message : "у статті замало тексту";
  throw new SummaryError(`не вдалося прочитати статтю: ${why}`, 502);
}

type Channel = { owner: string; profile: ChannelProfile | null; note: string | null };

/** Оцінку — у базу, якщо новина ще є. */
function keepFit(
  story: StoryRow,
  channel: Channel,
  fit: { score: number; why: string },
  choice: SummaryChoice,
  known: ModelInfo | null,
): StoryFit {
  const row: FitRow = {
    owner: channel.owner,
    storyId: story.id,
    score: fit.score,
    why: fit.why,
    profile: profileKey(channel.profile!),
    model: choice.model,
    modelTitle: known?.title ?? choice.model,
    createdAt: Date.now(),
  };
  if (getStory(story.id)) saveFit(row);
  return fitOf(row);
}

/** Стаття — у зміст і, якщо є під що, в оцінку. Одним викликом моделі. */
async function compose(story: StoryRow, channel: Channel): Promise<StoryDigest> {
  const { choice, known } = await usableModel();
  const article = await gather(story);

  const { text, cost } = await ask(
    summaryPrompt(
      {
        title: story.title,
        source: getSource(story.sourceId)?.title ?? story.sourceId,
        url: article.url,
        kind: article.kind,
        text: article.text,
      },
      channel.profile,
    ),
    "news-summary",
    choice,
  );

  const body = withoutFit(text);
  if (!parseSummary(body)) {
    throw new SummaryError("модель відповіла порожнім — спробуйте ще раз або іншою моделлю", 502);
  }

  const row: SummaryRow = {
    storyId: story.id,
    text: body,
    basis: article.kind === "thread" ? "discussion" : "article",
    sourceUrl: article.url,
    provider: choice.provider,
    model: choice.model,
    modelTitle: known?.title ?? choice.model,
    costUsd: cost,
    createdAt: Date.now(),
  };
  // Поки модель думала, стрічка могла новину прибрати: тоді й класти нікуди.
  if (getStory(story.id)) saveSummary(row);

  const fit = channel.profile ? parseFit(text) : null;
  return {
    summary: summaryOf(row),
    fit: fit ? keepFit(story, channel, fit, choice, known) : null,
    fitNote: channel.profile ? (fit ? null : "модель не дала оцінки — «заново» спробує ще раз") : channel.note,
  };
}

/** Лише оцінка — для змісту, який уже є: статтю вдруге не читаємо. */
async function rate(story: StoryRow, ready: SummaryRow, channel: Channel): Promise<StoryDigest> {
  const summary = summaryOf(ready);
  const { choice, known } = await usableModel();
  const { text } = await ask(
    fitPrompt({ title: story.title, gist: summary.gist, points: summary.points }, channel.profile!),
    "news-fit",
    choice,
  );
  const fit = parseFit(text);
  return {
    summary,
    fit: fit ? keepFit(story, channel, fit, choice, known) : null,
    fitNote: fit ? null : "модель не дала оцінки — «заново» спробує ще раз",
  };
}

/**
 * Зміст і оцінка новини для каналу `owner`: готове — одразу, бракує — скласти.
 *
 * Готовий зміст без оцінки для цього каналу — лише оцінка, коротким викликом.
 * `force` — скласти заново і зміст, і оцінку: після зміни моделі чи коли
 * перший вийшов невдалим.
 */
export function summarizeStory(
  id: string,
  opts: { owner?: string; force?: boolean } = {},
): Promise<StoryDigest> {
  const story = getStory(id);
  if (!story) return Promise.reject(new SummaryError("новини вже немає — стрічка її прибрала", 404));

  const owner = opts.owner ?? "";
  const { profile, note } = channelProfile(owner);
  const channel: Channel = { owner, profile, note };

  if (!opts.force) {
    const ready = summaryRow(id);
    if (ready) {
      const fit = profile ? fitRow(owner, id, profileKey(profile)) : null;
      if (fit || !profile) {
        return Promise.resolve({ summary: summaryOf(ready), fit: fit ? fitOf(fit) : null, fitNote: fit ? null : note });
      }
    }
  }

  const key = `${owner}\n${id}`;
  const pending = running.get(key);
  if (pending) return pending;

  const job = inTurn(() => {
    // Зміст міг з'явитись, поки ця кнопка чекала своєї черги.
    const ready = opts.force ? null : summaryRow(id);
    return ready ? rate(story, ready, channel) : compose(story, channel);
  }).finally(() => running.delete(key));
  running.set(key, job);
  return job;
}
