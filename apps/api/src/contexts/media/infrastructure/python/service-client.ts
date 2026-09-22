import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { config, REPO_ROOT, type ServiceName } from "../../../../platform/config";
import { singleton } from "../../../../platform/singleton";
import { createGpuLock, type GpuLock } from "../../domain/gpu-lock";
import { ProcError } from "../../../../platform/process";
import { sleep } from "../../../../platform/runtime";
import { PATIENT } from "../../../../platform/http";
import { logger } from "../../../../platform/logging";

/**
 * Python-аппи монорепо — `apps/tts`, `apps/music`, `apps/thumbs` — як HTTP-сервіси.
 *
 * Раніше кожен виклик був підпроцесом, який заново вантажив модель: Krea — півтори
 * хвилини, ACE-Step — хвилину. Тепер сервіс живе довго й тримає модель між
 * викликами, а протокол подій лишився тим самим, що й у stdout-скриптів: `log`,
 * `progress`, `artifact`, `result`, `error`. Звичайні `print()` пакетів усередині
 * приходять подіями `line` і віддаються в `onLine`, як колись рядки stdout.
 *
 * Сервіс піднімається сам на першому виклику (`uv run` у його аппі) і живе, поки
 * живе сервер. Його можна запустити й руками — тоді ми просто знайдемо його на
 * порту й користуватимемось.
 */

export type PyEvent =
  | { event: "log"; message: string; level?: "info" | "warn" | "error" }
  | {
      event: "progress";
      stage: string;
      done: number;
      total: number;
      eta_sec?: number;
      message?: string;
      [k: string]: unknown;
    }
  | { event: "artifact"; key: string; path: string }
  | { event: "result"; [k: string]: unknown }
  | { event: "error"; message: string }
  | { event: string; [k: string]: unknown };

export type ServiceCallOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
  /**
   * Чи потрібна задачі відеокарта. Типово так: тоді інші сервіси перед нею
   * вивантажують свої моделі, а паралельна задача чекає своєї черги.
   */
  gpu?: boolean;
  onEvent?: (e: PyEvent) => void;
  onLine?: (line: string, stream: "stdout" | "stderr") => void;
};

type Health = { ok: boolean; loaded: boolean; busy: boolean; op: string | null; pid: number };

type ServiceState = {
  procs: Partial<Record<ServiceName, ChildProcess>>;
  starting: Partial<Record<ServiceName, Promise<void>>>;
  /** Хвіст консолі сервісу — на випадок, коли він упав, не встигнувши сказати `error`. */
  tails: Partial<Record<ServiceName, string[]>>;
  gpu: GpuLock;
};

// Дочірні процеси переживають гаряче перезавантаження модуля, тож і ручки до них.
const state = singleton<ServiceState>("services.state", () => ({
  procs: {},
  starting: {},
  tails: {},
  gpu: createGpuLock(),
}));

export const SERVICES: ServiceName[] = ["tts", "music", "thumbs"];

export const serviceUrl = (name: ServiceName) =>
  `http://127.0.0.1:${config.services[name].port}`;

export const serviceApp = (name: ServiceName) => path.join(REPO_ROOT, "apps", name);

async function health(name: ServiceName, timeoutMs = 1500): Promise<Health | null> {
  try {
    const res = await fetch(`${serviceUrl(name)}/health`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok ? ((await res.json()) as Health) : null;
  } catch {
    return null;
  }
}

export async function servicesStatus(): Promise<
  Record<ServiceName, (Health & { url: string }) | { ok: false; url: string }>
> {
  const entries = await Promise.all(
    SERVICES.map(async (name) => {
      const h = await health(name);
      return [name, h ? { ...h, url: serviceUrl(name) } : { ok: false as const, url: serviceUrl(name) }];
    }),
  );
  return Object.fromEntries(entries) as never;
}

function remember(name: ServiceName, line: string) {
  const tail = (state.tails[name] ??= []);
  tail.push(line);
  if (tail.length > 200) tail.splice(0, tail.length - 200);
}

const tailOf = (name: ServiceName, lines = 20) =>
  (state.tails[name] ?? []).slice(-lines).join("\n");

/** Сервіс на порту; якщо його там немає — підняти й дочекатись. */
export async function ensureService(name: ServiceName): Promise<void> {
  if (await health(name)) return;
  // Паралельні виклики не мають народжувати два процеси на один порт.
  const pending = state.starting[name];
  if (pending) return pending;

  const svc = config.services[name];
  const starting = (async () => {
    const args = [
      "run",
      "--frozen",
      "--project",
      serviceApp(name),
      "python",
      "-m",
      `${name}_service`,
      "--port",
      String(svc.port),
      "--data",
      svc.data,
      "--idle-unload-sec",
      String(svc.idleUnloadSec ?? 900),
    ];
    logger.log(`uv ${args.join(" ")}`, name);
    mkdirSync(svc.data, { recursive: true });

    const child = spawn("uv", args, {
      // Робоча тека — дані сервісу, як колись корінь проєкту: пакети всередині
      // (ACE-Step) пишуть свої `.cache/` відносно неї, і в репозиторій їм не можна.
      cwd: svc.data,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
        PYTHONIOENCODING: "utf-8",
        /*
         * Робоча тека не бере участі в пошуку модулів.
         *
         * Python із `-m` кладе поточну теку першою в `sys.path`, а тека даних
         * тут — це старий проєкт, із якого сервіс колись виріс. У ньому лежить
         * ровесниця нашого пакета під тим самим іменем, і саме вона вигравала:
         * озвучка падала з `module 'qwen3tts' has no attribute 'load_model'`,
         * хоча в нашій копії ця функція є. Імпорт має йти з установленого
         * проєкту, а тека даних лишається текою даних.
         */
        PYTHONSAFEPATH: "1",
      },
      windowsHide: true,
    });
    state.procs[name] = child;
    state.tails[name] = [];

    for (const stream of [child.stdout, child.stderr]) {
      stream?.setEncoding("utf8");
      let buf = "";
      stream?.on("data", (chunk: string) => {
        buf += chunk;
        const lines = buf.split(/\r?\n/);
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          remember(name, line);
          logger.log(line, name);
        }
      });
    }
    child.on("exit", (code) => {
      if (state.procs[name] === child) delete state.procs[name];
      logger.log(`сервіс завершився з кодом ${code}`, name);
    });

    // Старт — це імпорт torch і FastAPI, секунд десять-двадцять. Модель
    // вантажиться пізніше, на першій задачі, і в це вікно не входить.
    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
      if (await health(name)) return;
      if (child.exitCode !== null) {
        throw new ProcError(
          `сервіс ${name} впав на старті:\n${tailOf(name)}`,
          child.exitCode,
          tailOf(name, 200),
        );
      }
      await sleep(500);
    }
    stopService(name);
    throw new ProcError(`сервіс ${name} не піднявся за три хвилини`, -1, tailOf(name, 200));
  })();

  state.starting[name] = starting;
  try {
    await starting;
  } finally {
    delete state.starting[name];
  }
}

export function stopService(name: ServiceName) {
  const child = state.procs[name];
  delete state.procs[name];
  if (!child?.pid) return;
  // `uv run` тримає під собою python, а той — CUDA-воркери; звичайний kill лишає їх.
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/f", "/t"], { windowsHide: true });
  } else {
    child.kill("SIGKILL");
  }
}

export function stopAllServices() {
  for (const name of SERVICES) stopService(name);
}

// Сервіси — діти цього сервера; пережити його вони не мають, інакше наступний
// старт знайде порт зайнятим процесом, про який уже ніхто не знає.
singleton("services.exitHook", () => {
  process.on("exit", stopAllServices);
  for (const sig of ["SIGINT", "SIGTERM"] as const) {
    process.on(sig, () => {
      stopAllServices();
      process.exit(0);
    });
  }
  return true;
});

// ── відеокарта ──────────────────────────────────────────────────────────────

/**
 * Узяти відеокарту — і звільнити під себе пам'ять.
 *
 * Сама черга живе в `domain/gpu-lock`: хто став раніше, той і піде перший.
 * Тут до неї додається те, заради чого вона й потрібна саме в цьому місці —
 * сусідні сервіси вивантажують свої моделі, бо Krea в NF4 і ACE-Step разом у
 * вісім гігабайтів не влазять.
 *
 * Черга потрібна не лише конвеєру: сторінка музики й сторінка мініатюр
 * працюють паралельно з ним, і кожна з них — ще один претендент на ту саму
 * карту.
 */
async function acquireGpu(
  name: ServiceName,
  what: string,
  onEvent?: (e: PyEvent) => void,
): Promise<() => void> {
  const busy = state.gpu.holder();
  if (busy) {
    onEvent?.({
      event: "log",
      message: `чекаю на відеокарту — зараз на ній ${busy}`,
      level: "info",
    });
  }

  const release = await state.gpu.acquire(`${name}/${what}`);

  await Promise.all(
    SERVICES.filter((other) => other !== name).map(async (other) => {
      const h = await health(other, 1000);
      if (!h?.loaded) return;
      try {
        await fetch(`${serviceUrl(other)}/unload`, {
          method: "POST",
          signal: AbortSignal.timeout(60_000),
        });
        onEvent?.({ event: "log", message: `${other}: модель вивантажено, щоб звільнити VRAM`, level: "info" });
      } catch {
        // Не вивантажився — задача все одно спробує; гірше не буде.
      }
    }),
  );

  return release;
}

// ── виклик ──────────────────────────────────────────────────────────────────

/**
 * Виклик операції сервісу. Семантика та сама, що була в підпроцесу:
 * `result` — значення, `error` — виняток, обрив без `result` — теж виняток.
 *
 * Відміна: розрив з'єднання сервіс бачить і кидає задачу на найближчій точці
 * (між чанками, кадрами, кроками дифузії). Якщо за п'ятнадцять секунд він так і
 * не звільнився — процес убивається, як колись підпроцес, і підніметься заново
 * на наступному виклику.
 */
export async function callService<T = Record<string, unknown>>(
  name: ServiceName,
  op: string,
  body: Record<string, unknown>,
  opts: ServiceCallOptions = {},
): Promise<T> {
  await ensureService(name);
  const release = opts.gpu === false ? () => {} : await acquireGpu(name, op, opts.onEvent);

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  opts.signal?.addEventListener("abort", onAbort, { once: true });
  let timedOut = false;
  const timer = opts.timeoutMs
    ? setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, opts.timeoutMs)
    : null;

  let result: T | null = null;
  let failure: string | null = null;
  const stderrTail: string[] = [];

  const handle = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    let e: PyEvent;
    try {
      e = JSON.parse(trimmed) as PyEvent;
    } catch {
      opts.onLine?.(raw, "stdout");
      return;
    }
    // Пінг лише тримає з'єднання живим, поки задачі нема чого сказати.
    if (e.event === "ping") return;
    if (e.event === "line") {
      const stream = (e as { stream?: string }).stream === "stderr" ? "stderr" : "stdout";
      const text = String((e as { text?: unknown }).text ?? "");
      if (stream === "stderr") {
        stderrTail.push(text);
        if (stderrTail.length > 200) stderrTail.shift();
      }
      opts.onLine?.(text, stream);
      return;
    }
    if (e.event === "result") result = e as unknown as T;
    if (e.event === "error") failure = String((e as { message?: unknown }).message ?? "");
    opts.onEvent?.(e);
  };

  try {
    if (opts.signal?.aborted) throw new ProcError("скасовано", -1, "");

    const res = await fetch(`${serviceUrl(name)}/run/${op}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
      // Node закриває запит після п'яти хвилин без жодного байта — так само, як
      // це робив Bun. Перший кадр Krea рахується вісім хвилин, і саме на цьому
      // крок мініатюри колись падав з вигаданою помилкою про пам'ять. Сервіс
      // шле пінги, але межу тут задає `timeoutMs`, а не транспорт.
      dispatcher: PATIENT,
    } as unknown as RequestInit);

    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => "");
      let message = text;
      try {
        message = String((JSON.parse(text) as { message?: unknown }).message ?? text);
      } catch {}
      throw new ProcError(message || `${name}/${op}: HTTP ${res.status}`, res.status, text);
    }

    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += value;
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) handle(line);
    }
    handle(buf);
  } catch (error) {
    if (controller.signal.aborted) {
      await settleCancel(name);
      throw new ProcError(
        timedOut
          ? `${name}/${op} не вклався у ${Math.round(opts.timeoutMs! / 1000)} с`
          : "скасовано",
        -1,
        stderrTail.join("\n"),
      );
    }
    if (error instanceof ProcError) throw error;
    // Відповіді вже ніхто не чекає — задача на сервісі (якщо він живий) мусить
    // звільнити відеокарту, а не рахувати в порожнечу.
    await fetch(`${serviceUrl(name)}/cancel`, {
      method: "POST",
      signal: AbortSignal.timeout(2000),
    }).catch(() => {});
    // З'єднання обірвалось без відміни. Код -1 — сервіс мертвий (OOM, access
    // violation у CUDA), і найкорисніше, що можна показати, — його консоль;
    // -2 — сервіс живий, обірвався лише транспорт.
    const alive = (await health(name, 1000)) !== null;
    const tail = stderrTail.slice(-20).join("\n") || tailOf(name);
    throw new ProcError(
      `${name}/${op}: ${alive ? "з'єднання з сервісом обірвалось" : "сервіс упав"}: ` +
        `${error instanceof Error ? error.message : String(error)}` +
        (tail ? `\n${tail}` : ""),
      alive ? -2 : -1,
      tail,
    );
  } finally {
    if (timer) clearTimeout(timer);
    opts.signal?.removeEventListener("abort", onAbort);
    release();
  }

  if (failure) throw new ProcError(failure, -1, stderrTail.join("\n"));
  if (result === null) {
    throw new ProcError(`${name}/${op} не віддав подію result`, -1, stderrTail.join("\n"));
  }
  return result;
}

/** Після відміни: дочекатись, поки сервіс кине задачу, або вбити його. */
async function settleCancel(name: ServiceName) {
  try {
    await fetch(`${serviceUrl(name)}/cancel`, {
      method: "POST",
      signal: AbortSignal.timeout(2000),
    });
  } catch {}

  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const h = await health(name, 1000);
    if (!h || !h.busy) return;
    await sleep(500);
  }

  // Задача застрягла всередині кроку, де точки відміни немає (завантаження ваг,
  // один довгий виклик моделі). Колись тут убивався підпроцес — так і лишається.
  logger.warn(`задача не відпустила відеокарту за 15 с — перезапускаю сервіс`, name);
  if (state.procs[name]) {
    stopService(name);
  } else {
    const h = await health(name, 1000);
    if (h?.pid && process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(h.pid), "/f", "/t"], { windowsHide: true });
    }
  }
}
