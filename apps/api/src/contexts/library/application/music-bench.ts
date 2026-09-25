import path from "node:path";
import { config, musicProject } from "../../../platform/config";
import { MediaBridge } from "../../media/public-api";
import { channelSetup } from "../../publishing/public-api";
import { singleton } from "../../../platform/singleton";
import { freeTrackName, insideOutputs, noteParent, trackAt, validTrackName } from "./tracks";
import { exists } from "../../../platform/files";

/**
 * Генерація підкладки поза задачею.
 *
 * Крок «музика» вміє зробити трек рівно під конкретну озвучку, але бібліотеку
 * так не назбираєш: щоб мати з чого вибирати наперед, треки треба вміти робити
 * просто так. Це той самий сервіс `apps/music`, лише запущений з окремої сторінки.
 *
 * Робіт тут дві, і друга — довша версія наявного треку. Вдалий чотирихвилинний
 * трек під двадцятихвилинне відео не покладеш, а описувати той самий настрій
 * заново, з пам'яті, — це лотерея. Тому опис, темп, тональність і зерно беруться
 * з самого треку, і генерація йде тим самим шляхом, що й будь-яка інша.
 *
 * Саме генерація, а не добудова наявного звуку: продовжити файл модель уміє
 * (`--extend-from`), але шов на стику чути, і уникнути його там нічим — модель
 * бачить кінець п'єси й дограє його. Генерація наново дає цілісну п'єсу; ціною
 * того, що звук виходить інший — той самий задум іншим дублем. Зерно тут не
 * відтворює оригінал: побітово однаковий трек воно дає лише при тій самій
 * довжині (заміряно: кореляція 1.000 проти 0.52 при іншій).
 *
 * Прогін один на весь сервер — на відеокарті все одно немає місця під другий,
 * а черга тут була б чесною відповіддю на питання, якого ніхто не ставив.
 * Стан живе в пам'яті: він цікавий рівно поки триває, і вкладка добирає його
 * опитуванням, а не потоком, бо оновлення приходять раз на кілька секунд.
 */

export type BenchProgress = {
  done: number;
  total: number;
  etaSec?: number;
  message?: string;
};

export type BenchLine = { ts: number; level: string; message: string };

export type BenchStatus = {
  running: boolean;
  name: string | null;
  prompt: string | null;
  targetSec: number | null;
  /** Зразок, якщо це довша версія: ім'я треку, з якого взято рецепт. */
  source: string | null;
  startedAt: number | null;
  finishedAt: number | null;
  progress: BenchProgress | null;
  log: BenchLine[];
  error: string | null;
  /** Що вийшло минулого разу — сторінка показує це поруч зі списком. */
  result: { path: string; name: string; durationSec: number } | null;
};

const LOG_LIMIT = 200;

/**
 * Внутрішній стан. `srcPath` назовні не йде: сторінці досить імені зразка, а
 * шлях потрібен рівно в одному місці — щоб записати спорідненість у сайдкар,
 * коли прогін закінчиться вдало.
 */
type Bench = BenchStatus & { abort: AbortController | null; srcPath: string | null };

// Прогін триває десятки хвилин і переживає не одне перезавантаження модуля:
// новий примірник має бачити той самий верстак, а не порожній.
const bench = singleton<Bench>("music.bench", () => ({
  running: false,
  name: null,
  prompt: null,
  targetSec: null,
  source: null,
  startedAt: null,
  finishedAt: null,
  progress: null,
  log: [],
  error: null,
  result: null,
  abort: null,
  srcPath: null,
}));

export function benchStatus(): BenchStatus {
  const { abort: _abort, srcPath: _srcPath, ...status } = bench;
  return status;
}

// loguru фарбує свої попередження ANSI-кодами; у стрічці на сторінці це
// виглядало б як `[32m2026-…`, тож колір знімаємо на вході.
const plain = (line: string) => line.replace(/\u001b\[[0-9;]*m/g, "");

function log(message: string, level: "info" | "warn" | "error" = "info") {
  bench.log.push({ ts: Date.now(), level, message: plain(message) });
  if (bench.log.length > LOG_LIMIT) bench.log.splice(0, bench.log.length - LOG_LIMIT);
}

export type GenerateInput = {
  name?: string;
  prompt?: string;
  durationSec: number;
  bpm?: number;
  vocal?: boolean;
};

export async function startGeneration(input: GenerateInput): Promise<BenchStatus> {
  if (bench.running) throw new Error("генерація вже триває");

  const targetSec = Math.round(input.durationSec);
  if (!Number.isFinite(targetSec) || targetSec < 10 || targetSec > 3600) {
    throw new Error("довжина має бути від 10 секунд до години");
  }

  // Порожній опис — стиль обраного каналу: у кожного свій, і каталог
  // поповнюють здебільшого під той канал, на який зараз дивляться.
  const style = channelSetup(null).settings;
  const prompt = (input.prompt ?? "").trim() || style.musicCaption;
  const bpm = Number.isFinite(input.bpm) ? Math.round(input.bpm!) : style.musicBpm;

  // Ім'я перевіряємо тим самим правилом, що й перейменування: файл лягає в ту
  // саму теку, і зробити з інтерфейсу те, чого потім не можна переназвати, було б дивно.
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  const name = validTrackName(input.name?.trim() || `bed-${stamp}`);
  if (!name) throw new Error("ім'я має бути з букв, цифр, пробілів, крапок або дефісів");

  const out = path.join(musicProject.outputs, `${name}.wav`);
  if (await exists(out)) throw new Error(`трек із таким іменем уже є: ${name}`);

  begin({ name, prompt, targetSec, source: null, message: `генерую ${targetSec} с` });
  log(`${name}: ${targetSec} с, ${bpm} bpm`);
  log(prompt);

  void run({
    prompt,
    duration: targetSec,
    out_name: name,
    bpm,
    seed_duration: config.music.seedDurationSec,
    vocal: Boolean(input.vocal),
  });

  return benchStatus();
}

// ── довша версія наявного треку ─────────────────────────────────────────────

export type LongerInput = {
  /** Трек-зразок — обов'язково з каталогу підкладок. */
  source: string;
  durationSec: number;
  /** Порожньо — опис самого зразка, а якщо й того немає, опис із конфігу. */
  prompt?: string;
};

/**
 * Той самий трек, але потрібної довжини.
 *
 * Рецепт цілком береться зі зразка: опис, темп, тональність, зерно, вокал. Далі
 * це звичайна генерація — той самий скрипт і той самий шлях, яким робиться
 * будь-яка підкладка. До восьми хвилин модель складає п'єсу одним проходом, далі
 * сама добудовує затравку ковзним вікном; шов, якщо він там і буде, лишається
 * всередині треку, якого ніхто ще не чув, а не на стику з уже прийнятим звуком.
 *
 * Звук зразка при цьому не зберігається — виходить інший дубль того самого
 * задуму. Зерно тут працює на схожість характеру, а не на відтворення: побітово
 * той самий трек воно дає лише при тій самій довжині.
 */
export async function startLonger(input: LongerInput): Promise<BenchStatus> {
  if (bench.running) throw new Error("генерація вже триває");
  if (!insideOutputs(input.source)) throw new Error("цей файл не з каталогу підкладок");

  const src = await trackAt(input.source);
  if (!src) throw new Error("файлу вже немає на диску");

  const targetSec = Math.round(input.durationSec);
  if (!Number.isFinite(targetSec)) throw new Error("довжина має бути числом секунд");
  if (targetSec < 10 || targetSec > 3600) {
    throw new Error("довжина має бути від 10 секунд до години");
  }
  // Коротша версія — теж законне бажання, але кнопка називається «подовжити»,
  // і мовчки зробити зворотне було б несподіванкою.
  if (src.durationSec !== null && targetSec <= src.durationSec) {
    throw new Error(
      `трек уже ${Math.round(src.durationSec)} с — ця кнопка робить довшу версію`,
    );
  }

  // Опис вирішує все. Свій опис зразка тут найкращий: він і породив те, що
  // людині сподобалось. Конфіг — остання соломинка для тих половини треків, що
  // лежать у каталозі ще з ручних прогонів, без сайдкара.
  const style = channelSetup(null).settings;
  const prompt = (input.prompt ?? "").trim() || src.caption || style.musicCaption;
  const bpm = src.bpm ?? style.musicBpm;

  // Ім'я не питаємо: це той самий трек іншої довжини, і назвати його так само,
  // лише з новою міткою хвилин, — рівно те, що людина зробила б руками. Стару
  // мітку в хвості прибираємо, щоб не збиралось «bed-4m-20m».
  const name = await freeTrackName(
    `${src.name.replace(/-\d+m$/i, "")}-${Math.round(targetSec / 60)}m`,
  );

  begin({
    name,
    prompt,
    targetSec,
    source: src.name,
    srcPath: src.path,
    message: `генерую ${targetSec} с`,
  });
  log(
    `${name}: ${targetSec} с за рецептом «${src.name}» — ${bpm} bpm` +
      `${src.keyscale ? `, ${src.keyscale}` : ""}${src.seed !== null ? `, зерно ${src.seed}` : ""}`,
  );
  log(prompt);

  void run({
    prompt,
    duration: targetSec,
    out_name: name,
    bpm,
    seed_duration: config.music.seedDurationSec,
    seed: src.seed,
    keyscale: src.keyscale || undefined,
    // Інструментал — типовий випадок, тож у прапорці тільки зворотне.
    vocal: src.instrumental === false,
  });

  return benchStatus();
}

// ── прогін ──────────────────────────────────────────────────────────────────

/** Займає верстак: стрічка й результат минулого прогону починаються з нуля. */
function begin(what: {
  name: string;
  prompt: string;
  targetSec: number;
  source: string | null;
  srcPath?: string;
  message: string;
}) {
  bench.running = true;
  bench.name = what.name;
  bench.prompt = what.prompt;
  bench.targetSec = what.targetSec;
  bench.source = what.source;
  bench.srcPath = what.srcPath ?? null;
  bench.startedAt = Date.now();
  bench.finishedAt = null;
  bench.progress = { done: 0, total: 1, message: what.message };
  bench.log = [];
  bench.error = null;
  bench.result = null;
  bench.abort = new AbortController();
}

/** Генерація й добудова — той самий скрипт, різниця лише в прапорцях. */
async function run(body: Record<string, unknown>) {
  try {
    const result = await MediaBridge.services.call<{ path: string; duration: number }>(
      "music",
      "generate",
      body,
      {
        signal: bench.abort?.signal,
        onEvent: (e) => {
          if (e.event === "log") log(String(e.message), (e.level as "info") ?? "info");
          if (e.event === "progress") {
            bench.progress = {
              done: Number(e.done),
              total: Number(e.total),
              etaSec: e.eta_sec as number | undefined,
              message: e.message as string | undefined,
            };
          }
        },
        // ACE-Step сипле десятки рядків loguru на кожен чанк; у стрічку пускаємо
        // лише те, що справді вимагає уваги.
        onLine: (line, stream) => {
          if (stream === "stderr" && !/WARNING|ERROR|CRITICAL/.test(line)) return;
          const trimmed = line.trim();
          if (trimmed) log(trimmed, stream === "stderr" ? "warn" : "info");
        },
      },
    );

    // Спорідненість пишемо лише тепер: до цієї миті писати не було куди, а
    // після зриву — нічого. Невдача тут не робить трек гіршим, тож у стрічку
    // йде попередження, а не помилка.
    if (bench.srcPath) {
      await noteParent(result.path, bench.srcPath).catch((e: unknown) =>
        log(`не записав, з чого добудовано: ${e instanceof Error ? e.message : e}`, "warn"),
      );
    }

    bench.result = {
      path: result.path,
      name: path.basename(result.path).replace(/\.wav$/i, ""),
      durationSec: Math.round(result.duration * 100) / 100,
    };
    bench.progress = { done: 1, total: 1, message: "готово" };
    log(`готово: ${result.duration.toFixed(1)} с → ${result.path}`);
  } catch (error) {
    bench.error = error instanceof Error ? error.message : String(error);
    log(bench.error, "error");
  } finally {
    bench.running = false;
    bench.finishedAt = Date.now();
    bench.abort = null;
  }
}

export function cancelGeneration() {
  if (!bench.running) return;
  bench.abort?.abort();
  log("зупиняю", "warn");
}
