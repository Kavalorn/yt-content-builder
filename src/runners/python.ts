import { run, ProcError } from "./proc";

/**
 * Запуск python-обгорток у чужих проєктах.
 *
 * Протокол навмисно найпростіший: кожен рядок stdout, який парситься як JSON з
 * полем `event`, — це подія; усе інше йде в лог як є. Так пакет `qwen3tts` може
 * і далі друкувати свої українські `print()`, не ламаючи парсер, а обгортка
 * дописує структуровані події поруч.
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

export type PythonRunOptions = {
  python: string;
  script: string;
  args: string[];
  cwd: string;
  env?: NodeJS.ProcessEnv;
  signal?: AbortSignal;
  timeoutMs?: number;
  onEvent?: (e: PyEvent) => void;
  onLine?: (line: string, stream: "stdout" | "stderr") => void;
};

export async function runPython<T = Record<string, unknown>>(
  opts: PythonRunOptions,
): Promise<T> {
  let result: T | null = null;
  let failure: string | null = null;

  const handle = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
      if (trimmed) opts.onLine?.(line, "stdout");
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      opts.onLine?.(line, "stdout");
      return;
    }

    const e = parsed as PyEvent;
    if (!e || typeof (e as { event?: unknown }).event !== "string") {
      opts.onLine?.(line, "stdout");
      return;
    }

    if (e.event === "result") result = e as unknown as T;
    if (e.event === "error") failure = String((e as { message?: unknown }).message ?? "");
    opts.onEvent?.(e);
  };

  const res = await run(
    opts.python,
    // -u обов'язково: без нього прогрес приходить пачкою в кінці, і півтори години
    // озвучки виглядають як зависання.
    ["-u", opts.script, ...opts.args],
    {
      cwd: opts.cwd,
      env: opts.env,
      signal: opts.signal,
      timeoutMs: opts.timeoutMs,
      onStdout: handle,
      onStderr: (line) => {
        if (line.trim()) opts.onLine?.(line, "stderr");
      },
    },
  );

  if (failure) throw new ProcError(failure, res.code, res.stderr);

  if (res.code !== 0) {
    const tail = res.stderr.trim().split("\n").slice(-20).join("\n");
    throw new ProcError(tail || `python завершився з кодом ${res.code}`, res.code, res.stderr);
  }

  if (result === null) {
    throw new ProcError("обгортка не віддала подію result", res.code, res.stderr);
  }

  return result;
}
