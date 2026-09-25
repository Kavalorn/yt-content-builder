import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { Bench, type BenchCore } from "../domain/bench";
import { singleton } from "../../../platform/singleton";
import { config, defaultVideoApp } from "../../../platform/config";
import { MediaBridge, ThumbGeometry, type ThumbRunCtx } from "../../media/public-api";
import {
  cancelChore,
  choreInFlight,
  choreSlot,
  enqueueChore,
} from "../../production/public-api";

/**
 * Пісочниця мініатюр.
 *
 * Те саме, що крок 7, тільки без задачі: та сама `generateThumbs`, той самий
 * сервіс `apps/thumbs`, той самий процес на всю серію. Функція спільна з кроком — не
 * «схожа», а та сама, — тож підібране тут у справжньому прогоні вийде так само.
 *
 * Навіщо вона, якщо мініатюра тепер прив'язана до задачі. Затим, що промпт
 * підбирають не мініатюрою, а серіями: спершу треба намацати, як модель узагалі
 * читає формулювання й де в неї ламаються літери, і робити це, заводячи відео,
 * задорого.
 *
 * Розмір тут, на відміну від кроку, вибирається. У задачі він завжди
 * мініатюрний 1280×720 — інших YouTube не приймає, — а пісочницею користуються
 * ще й щоб подивитись, як та сама сцена лягає в інше співвідношення сторін.
 *
 * ЧЕРГА СПІЛЬНА З ЗАДАЧАМИ, і це не формальність. Пісочниця крутить ту саму
 * відеокарту й ті самі десятки гігабайтів під ваги, що й крок 7; запущена
 * поверх працюючої задачі, вона не «трохи сповільнює» — вона валить обидва
 * завантаження. Тому прогін стає в чергу службовою роботою й чекає слот, як усі.
 */

/** Кадри пісочниці лежать поруч із мініатюрами задач, під власним іменем. */
// Верстак — бібліотечний інструмент, не відео каналу: його кадри лягають в аппу з конфігу.
export const benchOutDir = path.join(defaultVideoApp.out, "thumbs", "_bench");

/** Префікс файлів: `bench_<зерно>.png`, плюс сайдкар із промптом поруч. */
const NAME = "bench";
const FILE = /^bench_(\d+)\.png$/i;

/** Під цим іменем прогін стоїть у черзі — він один на весь верстак. */
const CHORE = "thumb.bench";

export type ThumbBenchStatus = BenchCore & {
  prompt: string | null;
  width: number;
  height: number;
  /** Скільки токенів коштує один кадр цього розміру — і є ціна вибору. */
  tokens: number;
  /** Скільки кадрів замовлено — щоб було видно, скількох іще чекати. */
  count: number;
  /** Готові кадри. Дописуються по одному, щойно модель їх віддає. */
  candidates: string[];
  /**
   * Місце в черзі: 0 — працює зараз, 1 і далі — скільки прогонів попереду,
   * `null` — у черзі його немає.
   */
  place: number | null;
};

// Прогін триває хвилини й переживає перезавантаження модуля — тож верстак і
// його підписи мусять бути одні на процес, а не на примірник.
const bench = singleton("thumb.bench", () => new Bench());

type Meta = Pick<ThumbBenchStatus, "prompt" | "width" | "height" | "count" | "candidates">;

const meta = singleton<Meta>("thumb.meta", () => ({
  prompt: null,
  width: config.thumb.width,
  height: config.thumb.height,
  count: config.thumb.count,
  candidates: [],
}));

export function thumbBenchStatus(): ThumbBenchStatus {
  const core = bench.core();
  const place = choreSlot(CHORE)?.place ?? null;
  // Прогін стоїть у черзі й ще нічого не робив. Стрічка й помилка в верстаку
  // при цьому лишились від МИНУЛОГО прогону, і показувати їх зараз означало б
  // приписати новому чужий зрив — тож поки він чекає слот, їх немає.
  const waiting = place !== null && place > 0 && !core.running;

  return {
    ...core,
    ...meta,
    log: waiting ? [] : core.log,
    error: waiting ? null : core.error,
    tokens: ThumbGeometry.tokens(meta.width, meta.height),
    place,
  };
}

/**
 * Те саме, але з добором із диска.
 *
 * Стан верстака живе в пам'яті й після перезапуску сервера порожній — а кадри
 * минулого прогону лежать на місці. Сторінка, яка каже «порожньо», дивлячись на
 * теку з картинками, бреше; тому перед першою відповіддю ми туди зазираємо.
 *
 * Береться хвіст за часом файлу, а не за зерном: зерна тепер випадкові, і
 * «більше зерно» більше не означає «пізніший кадр».
 */
export async function thumbBenchSnapshot(): Promise<ThumbBenchStatus> {
  if (!bench.running && meta.candidates.length === 0) {
    let names: string[];
    try {
      names = (await readdir(benchOutDir)).filter((n) => FILE.test(n));
    } catch {
      names = [];
    }

    const dated = await Promise.all(
      names.map(async (n) => {
        const full = path.join(benchOutDir, n);
        const when = await stat(full)
          .then((s) => s.mtimeMs)
          .catch(() => 0);
        return { full, when };
      }),
    );

    meta.candidates = dated
      .sort((a, b) => a.when - b.when)
      .slice(-config.thumb.count)
      .map((f) => f.full);
  }
  return thumbBenchStatus();
}

export type ThumbTestInput = {
  prompt?: string;
  count?: number;
  width?: number;
  height?: number;
};

export function startThumbTest(input: ThumbTestInput): ThumbBenchStatus {
  if (bench.running || choreInFlight(CHORE)) throw new Error("прогін уже стоїть у черзі");

  const prompt = (input.prompt ?? "").trim();
  if (!prompt) throw new Error("порожній промпт — моделі нема що малювати");

  const count = Math.min(Math.max(Math.round(input.count ?? config.thumb.count), 1), 24);
  // Сторона кратна шістнадцяти не з примхи: інакше пайплайн округлить її сам і
  // намалює не той розмір, який показано на сторінці.
  const width = ThumbGeometry.snap(Math.min(Math.max(input.width ?? config.thumb.width, 256), 2048));
  const height = ThumbGeometry.snap(Math.min(Math.max(input.height ?? config.thumb.height, 256), 2048));

  // Не заміна об'єкта, а правка на місці: посилання на нього роздане.
  Object.assign(meta, { prompt, width, height, count, candidates: [] });

  enqueueChore({
    id: CHORE,
    title: "пісочниця мініатюр",
    run: (signal) => run({ prompt, count, width, height, signal }),
  });

  return thumbBenchStatus();
}

async function run(input: {
  prompt: string;
  count: number;
  width: number;
  height: number;
  signal: AbortSignal;
}) {
  // Верстак підмінює контекст кроку: ті самі поля, лише пишуться в стрічку
  // сторінки, а не в журнал задачі — задачі під пісочницею немає.
  const own = bench.begin({ done: 0, total: input.count + 1, message: "завантажую модель" });

  // Черга вміє знімати роботу зі слоту; верстак — своєю кнопкою. Дві мотузки до
  // одного дзвона, тож смикання за будь-яку має спиняти прогін.
  const stop = () => bench.cancel();
  input.signal.addEventListener("abort", stop);

  const ctx: ThumbRunCtx = {
    log: (message, level) => bench.log(message, (level as "info") ?? "info"),
    progress: (p) => bench.progress(p),
    signal: own,
  };

  try {
    const { paths } = await MediaBridge.thumbs.generate(ctx, {
      outDir: benchOutDir,
      prompt: input.prompt,
      seeds: ThumbGeometry.randomSeeds(input.count),
      name: NAME,
      width: input.width,
      height: input.height,
      // Кадр з'являється на сторінці, щойно ліг на диск: серія з шести іде
      // хвилин десять, і тримати порожньо, маючи три готові, немає причин.
      onFrame: (file) => meta.candidates.push(file),
    });

    bench.progress({ done: input.count + 1, total: input.count + 1, message: "готово" });
    bench.log(`${paths.length} кадрів готово`);
  } catch (error) {
    // Зупинений вручну прогін уже сказав про себе рядком «зупиняю». Писати
    // поверх нього ще й червону помилку означало б назвати аварією те, що
    // людина щойно зробила сама.
    if (!own.aborted) bench.fail(error);
  } finally {
    input.signal.removeEventListener("abort", stop);
    bench.end();
  }
}

/**
 * Зняти прогін — байдуже, чи він працює, чи ще чекає слот.
 *
 * Спершу черга: вона знімає прогін зі списку, а той, що вже в слоті, обриває
 * своїм сигналом — верстак на нього підписаний і спиняється сам. Смикати після
 * цього ще й `bench.cancel()` не можна: у стрічку лягало б два «зупиняю».
 *
 * Пряма зупинка лишається на випадок, якого черга не знає: верстак у роботі, а
 * запису про нього в черзі немає.
 */
export function cancelThumbTest() {
  if (cancelChore(CHORE)) return;
  if (bench.running) bench.cancel();
}

