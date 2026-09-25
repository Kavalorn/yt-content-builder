import { randomUUID } from "node:crypto";
import { copyFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { AbTest } from "@ycb/contracts";
import { grayPixels, toJpeg } from "../../../platform/ffmpeg";
import { exists, writeFile } from "../../../platform/files";
import { logger } from "../../../platform/logging";
import {
  LETTERS,
  MAX_VARIANTS,
  PRINT_HEIGHT,
  PRINT_WIDTH,
  printOf,
  resultDueAt,
  TEST_DAYS,
  variantTitles,
  verdictOf,
  whichThumb,
  whichTitle,
  type Seen,
} from "../domain/ab-test";
import {
  abTestRow,
  abTestRows,
  abTestsLaunchedBefore,
  patchAbTest,
  saveAbTest,
  type AbTestRow,
  type AbThumbRow,
} from "../infrastructure/persistence/ab-tests";
import {
  lookBytes,
  videoLooks,
  videoStudioUrl,
  videoUrl,
  YouTubeError,
} from "../infrastructure/youtube/youtube-api";

/**
 * A/B-тест назви й мініатюри.
 *
 * YouTube уміє це сам — «Test & Compare» у Studio: до трьох варіантів, глядачі
 * бачать їх одночасно й порівну, переможця обирає час перегляду. Але API для
 * нього немає, і запустити тест звідси неможливо. Тож робота модуля — усе
 * навколо тесту, крім самого тесту:
 *
 *   1. У мить публікації зібрати набір: мініатюри й назви, з яких вибирати, —
 *      окремими файлами, щоб їх можна було завантажити в Studio як є.
 *   2. Запам'ятати, що тест запустили. Звідси цього не видно, тож каже людина.
 *   3. Через два тижні подивитись, що лишилось на відео, і записати.
 *
 * Свій тест поверх API — міняти мініатюру щодня й рівняти дні — тут свідомо не
 * робиться. Відео каналу набирає майже все в перші дні, і день А від дня Б
 * різниться аудиторією сильніше, ніж мініатюрою: такий тест міряв би дні.
 */

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** Як часто повторювати перевірку, яка не вдалась: мережа, згода, квота. */
const RETRY_MS = 6 * HOUR_MS;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Відмова з кодом — маршрут віддає її як є. */
export class AbTestError extends Error {
  constructor(
    text: string,
    readonly status = 400,
  ) {
    super(text);
    this.name = "AbTestError";
  }
}

const viewOf = (row: AbTestRow): AbTest => ({
  videoId: row.videoId,
  jobId: row.jobId,
  url: videoUrl(row.videoId),
  studioUrl: videoStudioUrl(row.videoId),
  thumbs: row.thumbs.map((t) => t.path),
  titles: row.titles,
  createdAt: row.createdAt,
  launchedAt: row.launchedAt,
  dueAt: row.launchedAt === null ? null : resultDueAt(row.launchedAt),
  checkedAt: row.checkedAt,
  problem: row.problem,
  decidedAt: row.decidedAt,
  keptThumb: row.keptThumb,
  keptTitle: row.keptTitle,
});

export function abTestOf(videoId: string): AbTest | null {
  const row = abTestRow(videoId);
  return row ? viewOf(row) : null;
}

/** Усі тести — історія того, що перемагає на каналі. Найсвіжіші перші. */
export const listAbTests = (): AbTest[] => abTestRows().map(viewOf);

// ── набір ───────────────────────────────────────────────────────────────────

/** Відбиток файлу. Не знявся — `null`: цей варіант просто не впізнаватиметься. */
async function printOfFile(file: string, signal?: AbortSignal): Promise<string | null> {
  try {
    return printOf(await grayPixels(file, PRINT_WIDTH, PRINT_HEIGHT, signal));
  } catch (error) {
    logger.warn(`відбиток ${file} не знявся: ${message(error)}`, "AbTest");
    return null;
  }
}

/**
 * Копія варіанта для набору — JPEG з буквою й відео в імені.
 *
 * Копія, а не посилання на кадр серії: після публікації крок мініатюри можна
 * пройти ще раз, і `thumb.jpg` під набором мовчки підмінився б. Відео в імені —
 * бо «опублікувати ще раз» збирає другий набір у ту саму теку.
 *
 * JPEG, бо кадри серії — PNG, а PNG 1280×720 із фотофоном не влазить у два
 * мегабайти, які YouTube дозволяє на мініатюру.
 */
async function snapshot(
  source: string,
  videoId: string,
  letter: string,
  signal?: AbortSignal,
): Promise<string> {
  const dest = path.join(path.dirname(source), `ab-${videoId}-${letter.toLowerCase()}.jpg`);
  if (/\.jpe?g$/i.test(source)) await copyFile(source, dest);
  else await toJpeg(source, dest, 3, signal);
  return dest;
}

/** Варіант тесту: картинка й назва під нею. Порожня назва — «як у A». */
export type AbVariant = { thumb: string; title: string };

export type AbTestInput = {
  jobId: string;
  videoId: string;
  channelId: string;
  /** Варіанти: той, з яким відео вийшло на канал, перший, далі B і C. */
  variants: AbVariant[];
  signal?: AbortSignal;
};

/**
 * Набір для A/B-тесту — у мить публікації.
 *
 * Тест починається з картинок: без другої мініатюри набору немає, і назви B і
 * C тоді не потрібні теж. Варіант, файлу якого вже немає, у набір не йде —
 * разом зі своєю назвою: показати його людині все одно не буде чим.
 */
export async function createAbTest(input: AbTestInput): Promise<AbTest | null> {
  const present: AbVariant[] = [];
  for (const variant of input.variants) {
    if (present.length === MAX_VARIANTS) break;
    if (present.some((v) => v.thumb === variant.thumb)) continue;
    if (await exists(variant.thumb)) present.push(variant);
  }

  if (present.length < 2) return null;

  const titles = variantTitles(
    present[0]!.title,
    present.slice(1).map((v) => v.title),
    present.length,
  );

  const thumbs: AbThumbRow[] = [];
  for (const [i, variant] of present.entries()) {
    const file = await snapshot(variant.thumb, input.videoId, LETTERS[i]!, input.signal);
    thumbs.push({ path: file, print: await printOfFile(file, input.signal) });
  }

  const row: AbTestRow = {
    videoId: input.videoId,
    jobId: input.jobId,
    channelId: input.channelId,
    createdAt: Date.now(),
    thumbs,
    titles,
    launchedAt: null,
    checkedAt: null,
    problem: null,
    decidedAt: null,
    keptThumb: null,
    keptTitle: null,
  };
  saveAbTest(row);
  return viewOf(row);
}

// ── запуск і підсумок ───────────────────────────────────────────────────────

function known(videoId: string): AbTestRow {
  const row = abTestRow(videoId);
  if (!row) throw new AbTestError("для цього відео набору A/B-тесту немає", 404);
  return row;
}

/**
 * Людина запустила тест у Studio.
 *
 * Лише її слово: API не каже, чи тест іде. Без цієї позначки через два тижні
 * записалось би «лишилась A» про тест, якого не було, — а це вже неправда в
 * історії, на якій потім вчитимуться.
 */
export function launchAbTest(videoId: string): AbTest {
  const row = known(videoId);
  if (row.decidedAt) throw new AbTestError("підсумок уже записано — спершу скиньте його", 409);
  patchAbTest(videoId, { launchedAt: Date.now(), problem: null });
  return abTestOf(videoId)!;
}

/** Помилково натиснуте «запущено» — або тест перезапускають із чистого аркуша. */
export function resetAbTest(videoId: string): AbTest {
  known(videoId);
  patchAbTest(videoId, {
    launchedAt: null,
    checkedAt: null,
    problem: null,
    decidedAt: null,
    keptThumb: null,
    keptTitle: null,
  });
  return abTestOf(videoId)!;
}

/**
 * Що зараз на відео: котра назва й котра мініатюра з набору.
 *
 * Мініатюра — за відбитком: YouTube віддає її своїм JPEG, і з нашим файлом
 * побайтово вона не збігається ніколи. Мініатюру з набору з одного файлу не
 * качаємо зовсім — рівняти її нема з чим.
 */
async function observe(row: AbTestRow, signal?: AbortSignal): Promise<Seen> {
  const looks = await videoLooks([row.videoId], row.channelId, signal);
  const look = looks.get(row.videoId);
  if (!look) throw new YouTubeError("відео на каналі немає — його прибрали?", 404);

  const title = whichTitle(look.title, row.titles);
  if (row.thumbs.length < 2) return { thumb: null, title };

  const file = path.join(os.tmpdir(), `ycb-look-${randomUUID()}.jpg`);
  try {
    await writeFile(file, await lookBytes(look.thumbUrl, signal));
    const live = printOf(await grayPixels(file, PRINT_WIDTH, PRINT_HEIGHT, signal));
    return { thumb: whichThumb(live, row.thumbs.map((t) => t.print)), title };
  } finally {
    await rm(file, { force: true });
  }
}

/** Подивитись і записати. Невдача лишається в рядку — панель покаже чому. */
async function settle(row: AbTestRow, signal?: AbortSignal): Promise<void> {
  const now = Date.now();
  try {
    const seen = await observe(row, signal);
    patchAbTest(row.videoId, {
      checkedAt: now,
      problem: null,
      decidedAt: now,
      ...verdictOf(seen, row.titles),
    });
  } catch (error) {
    patchAbTest(row.videoId, { checkedAt: now, problem: message(error) });
    throw error;
  }
}

/**
 * Підбити підсумок просто зараз.
 *
 * Для випадку, коли Studio вже показав результат — тест буває коротшим за два
 * тижні. Кидає, а не мовчить: це кнопка, і причину відмови людина має
 * побачити.
 */
export async function settleAbTest(videoId: string, signal?: AbortSignal): Promise<AbTest> {
  const row = known(videoId);
  if (row.launchedAt === null) throw new AbTestError("тест ще не запущено", 409);
  await settle(row, signal);
  return abTestOf(videoId)!;
}

// ── фон ─────────────────────────────────────────────────────────────────────

/**
 * Тести, чиї два тижні минули, — підбити.
 *
 * По одному: запит на відео коштує одиницю квоти, але квота спільна з
 * вивантаженням, і десять запитів разом були б тим самим, що один на десять
 * відео. Невдалу перевірку повторюємо не частіше, ніж раз на шість годин.
 */
export async function settleDueAbTests(): Promise<number> {
  const now = Date.now();
  let settled = 0;

  for (const row of abTestsLaunchedBefore(now - TEST_DAYS * DAY_MS)) {
    if (row.checkedAt !== null && now - row.checkedAt < RETRY_MS) continue;
    try {
      await settle(row);
      settled += 1;
    } catch (error) {
      // Причина вже в рядку. У журнал — лише несподіване: від'єднаний канал
      // панель і так показує.
      if (!(error instanceof YouTubeError)) {
        logger.warn(`A/B-тест ${row.videoId}: ${message(error)}`, "AbTest");
      }
    }
  }

  return settled;
}

let timer: NodeJS.Timeout | null = null;
let ticking = false;

/** Раз на годину — підсумок за два тижні не має поспішати точніше. */
export function watchAbTests(): void {
  if (timer) return;

  const tick = async () => {
    if (ticking) return;
    ticking = true;
    try {
      await settleDueAbTests();
    } finally {
      ticking = false;
    }
  };

  timer = setInterval(() => void tick(), HOUR_MS);
  timer.unref?.();
}
