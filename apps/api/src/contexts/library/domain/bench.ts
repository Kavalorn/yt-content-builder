/**
 * Верстак: один довгий прогін на відеокарті поза задачею, за яким стежать зі
 * сторінки. Прогін рівно один, стан живе в пам'яті, вкладка добирає його опитуванням.
 */
export type BenchProgress = {
  done: number;
  total: number;
  etaSec?: number;
  message?: string;
};

export type BenchLine = { ts: number; level: string; message: string };

/** Спільна частина стану — кожен верстак додає до неї свої поля. */
export type BenchCore = {
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  progress: BenchProgress | null;
  log: BenchLine[];
  error: string | null;
};

const LOG_LIMIT = 200;

/** loguru і ACE-Step фарбують попередження ANSI-кодами — на сторінці це сміття. */
const plain = (line: string) => line.replace(/\u001b\[[0-9;]*m/g, "");

export class Bench {
  private state: BenchCore = {
    running: false,
    startedAt: null,
    finishedAt: null,
    progress: null,
    log: [],
    error: null,
  };

  private abort: AbortController | null = null;

  get running(): boolean {
    return this.state.running;
  }

  get signal(): AbortSignal | undefined {
    return this.abort?.signal;
  }

  core(): BenchCore {
    return { ...this.state, log: this.state.log };
  }

  /** Займає верстак. Кидає, якщо він уже зайнятий: другий прогін не влізе. */
  begin(firstProgress: BenchProgress): AbortSignal {
    if (this.state.running) throw new Error("прогін уже триває");

    this.abort = new AbortController();
    this.state = {
      running: true,
      startedAt: Date.now(),
      finishedAt: null,
      progress: firstProgress,
      log: [],
      error: null,
    };
    return this.abort.signal;
  }

  log(message: string, level: "info" | "warn" | "error" = "info") {
    this.state.log.push({ ts: Date.now(), level, message: plain(message) });
    const extra = this.state.log.length - LOG_LIMIT;
    if (extra > 0) this.state.log.splice(0, extra);
  }

  progress(p: BenchProgress) {
    this.state.progress = p;
  }

  fail(error: unknown) {
    this.state.error = error instanceof Error ? error.message : String(error);
    this.log(this.state.error, "error");
  }

  /** Звільняє верстак. Стрічка й результат лишаються — їх ще читають. */
  end() {
    this.state.running = false;
    this.state.finishedAt = Date.now();
    this.abort = null;
  }

  cancel() {
    if (!this.state.running) return;
    this.abort?.abort();
    this.log("зупиняю", "warn");
  }
}
