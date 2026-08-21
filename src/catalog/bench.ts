import path from "node:path";
import { config, musicProject } from "../config";
import { runPython } from "../runners/python";
import { validTrackName } from "./music";

/**
 * Генерація підкладки поза задачею.
 *
 * Крок «музика» вміє зробити трек рівно під конкретну озвучку, але бібліотеку
 * так не назбираєш: щоб мати з чого вибирати наперед, треки треба вміти робити
 * просто так. Це той самий `music_run.py`, лише запущений з окремої сторінки.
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
  startedAt: number | null;
  finishedAt: number | null;
  progress: BenchProgress | null;
  log: BenchLine[];
  error: string | null;
  /** Що вийшло минулого разу — сторінка показує це поруч зі списком. */
  result: { path: string; name: string; durationSec: number } | null;
};

const LOG_LIMIT = 200;

type Bench = BenchStatus & { abort: AbortController | null };

const bench: Bench = {
  running: false,
  name: null,
  prompt: null,
  targetSec: null,
  startedAt: null,
  finishedAt: null,
  progress: null,
  log: [],
  error: null,
  result: null,
  abort: null,
};

export function benchStatus(): BenchStatus {
  const { abort: _abort, ...status } = bench;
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

  const prompt = (input.prompt ?? "").trim() || config.music.caption;
  const bpm = Number.isFinite(input.bpm) ? Math.round(input.bpm!) : config.music.bpm;

  // Ім'я перевіряємо тим самим правилом, що й перейменування: файл лягає в ту
  // саму теку, і зробити з інтерфейсу те, чого потім не можна переназвати, було б дивно.
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  const name = validTrackName(input.name?.trim() || `bed-${stamp}`);
  if (!name) throw new Error("ім'я має бути з букв, цифр, пробілів, крапок або дефісів");

  const out = path.join(musicProject.outputs, `${name}.wav`);
  if (await Bun.file(out).exists()) throw new Error(`трек із таким іменем уже є: ${name}`);

  bench.running = true;
  bench.name = name;
  bench.prompt = prompt;
  bench.targetSec = targetSec;
  bench.startedAt = Date.now();
  bench.finishedAt = null;
  bench.progress = { done: 0, total: 1, message: `генерую ${targetSec} с` };
  bench.log = [];
  bench.error = null;
  bench.result = null;
  bench.abort = new AbortController();

  log(`${name}: ${targetSec} с, ${bpm} bpm`);
  log(prompt);

  void generate({ name, prompt, targetSec, bpm, vocal: Boolean(input.vocal) });

  return benchStatus();
}

async function generate(input: {
  name: string;
  prompt: string;
  targetSec: number;
  bpm: number;
  vocal: boolean;
}) {
  try {
    const result = await runPython<{ path: string; duration: number }>({
      python: config.python.music,
      script: musicProject.runner,
      args: [
        "--prompt",
        input.prompt,
        "--duration",
        String(input.targetSec),
        "--out-name",
        input.name,
        "--bpm",
        String(input.bpm),
        "--seed-duration",
        String(config.music.seedDurationSec),
        ...(input.vocal ? ["--vocal"] : []),
      ],
      cwd: musicProject.root,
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
    });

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
