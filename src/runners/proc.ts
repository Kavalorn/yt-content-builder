import { spawn, type ChildProcess } from "node:child_process";

/**
 * Спільна обгортка над `spawn`. Дві причини, чому тут `node:child_process`, а не
 * `Bun.spawn`: по-перше, на Windows `claude` — це `.cmd`, який без `shell: true`
 * просто не запуститься; по-друге, обидва наші пайплайни (python і claude) звітують
 * прогрес рядками в stdout, і зручно мати один порядковий розбір на всіх.
 *
 * Хвіст без `\n` теж віддається — інакше останній рядок процесу, який завершився
 * без переводу рядка, тихо зникає разом із фінальним статусом.
 */

export type ProcResult = { code: number; stdout: string; stderr: string };

export type ProcOptions = {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  /** Одним рядком через cmd.exe/sh. Обов'язково для `claude` на Windows. */
  shell?: boolean;
  /** Що подати в stdin і одразу закрити. Так довгі промпти не треба екранувати. */
  stdin?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  onStdout?: (line: string) => void;
  onStderr?: (line: string) => void;
  /** Скільки байт лишити в пам'яті. Рендер Remotion пише десятки мегабайт. */
  keepBytes?: number;
};

const DEFAULT_KEEP = 1 << 20;

/**
 * Розбиття на рядки по `\r\n`, `\n` і одинокому `\r`.
 *
 * Останнє потрібне через Remotion: його прогрес рендера перемальовується
 * поверненням каретки без переводу рядка, тож без цього години рендера
 * накопичувались би одним нескінченним рядком і не давали жодного прогресу.
 * Хвостовий `\r` лишається в буфері — він цілком може виявитись початком `\r\n`.
 */
class LineSplitter {
  private buf = "";
  constructor(private readonly emit: (line: string) => void) {}

  push(chunk: string) {
    this.buf += chunk;

    for (;;) {
      const idx = this.buf.search(/\r|\n/);
      if (idx < 0) break;

      const ch = this.buf[idx];
      if (ch === "\r" && idx === this.buf.length - 1) break;

      const skip = ch === "\r" && this.buf[idx + 1] === "\n" ? 2 : 1;
      const line = this.buf.slice(0, idx);
      this.buf = this.buf.slice(idx + skip);
      this.emit(line);
    }
  }

  flush() {
    if (this.buf.length === 0) return;
    const line = this.buf.replace(/\r$/, "");
    this.buf = "";
    this.emit(line);
  }
}

export class ProcError extends Error {
  constructor(
    message: string,
    readonly code: number,
    readonly stderr: string,
  ) {
    super(message);
    this.name = "ProcError";
  }
}

export function run(
  command: string,
  args: string[] | undefined,
  opts: ProcOptions = {},
): Promise<ProcResult> {
  const keep = opts.keepBytes ?? DEFAULT_KEEP;

  return new Promise((resolve, reject) => {
    let child: ChildProcess;
    try {
      child = spawn(command, args ?? [], {
        cwd: opts.cwd,
        env: opts.env ?? process.env,
        shell: opts.shell ?? false,
        windowsHide: true,
      });
    } catch (err) {
      reject(err);
      return;
    }

    let out = "";
    let err = "";
    let settled = false;

    const keepTail = (acc: string, chunk: string) => {
      const next = acc + chunk;
      return next.length > keep ? next.slice(next.length - keep) : next;
    };

    const outLines = new LineSplitter((line) => {
      out = keepTail(out, line + "\n");
      opts.onStdout?.(line);
    });
    const errLines = new LineSplitter((line) => {
      err = keepTail(err, line + "\n");
      opts.onStderr?.(line);
    });

    child.stdout?.setEncoding("utf8");
    child.stderr?.setEncoding("utf8");
    child.stdout?.on("data", (c: string) => outLines.push(c));
    child.stderr?.on("data", (c: string) => errLines.push(c));

    const kill = () => {
      if (child.pid === undefined) return;
      // На Windows звичайний SIGTERM не вбиває дерево процесів: python лишає
      // після себе CUDA-воркери, а claude — вузол Node. taskkill /T знімає гілку.
      if (process.platform === "win32") {
        spawn("taskkill", ["/pid", String(child.pid), "/f", "/t"], {
          windowsHide: true,
        }).on("error", () => child.kill("SIGKILL"));
      } else {
        child.kill("SIGKILL");
      }
    };

    const timer = opts.timeoutMs
      ? setTimeout(() => {
          if (settled) return;
          settled = true;
          kill();
          reject(new ProcError(`процес не вклався у ${Math.round(opts.timeoutMs! / 1000)} с`, -1, err));
        }, opts.timeoutMs)
      : null;

    const onAbort = () => {
      if (settled) return;
      settled = true;
      kill();
      reject(new ProcError("скасовано", -1, err));
    };
    opts.signal?.addEventListener("abort", onAbort, { once: true });

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onAbort);
    };

    child.on("error", (e) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(e);
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      cleanup();
      outLines.flush();
      errLines.flush();
      resolve({ code: code ?? -1, stdout: out, stderr: err });
    });

    if (opts.stdin !== undefined) {
      child.stdin?.end(opts.stdin);
    } else {
      child.stdin?.end();
    }
  });
}

/** Те саме, але ненульовий код — це помилка. */
export async function runOrThrow(
  command: string,
  args: string[] | undefined,
  opts: ProcOptions = {},
): Promise<ProcResult> {
  const res = await run(command, args, opts);
  if (res.code !== 0) {
    const tail = res.stderr.trim().split("\n").slice(-20).join("\n");
    throw new ProcError(tail || `процес завершився з кодом ${res.code}`, res.code, res.stderr);
  }
  return res;
}
