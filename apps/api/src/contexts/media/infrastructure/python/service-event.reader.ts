import { ProcError } from "../../../../platform/process";
import type { PyEvent, ServiceCallOptions } from "./python-service.types";

const STDERR_KEEP_LINES = 200;

/** NDJSON-потік однієї операції сервісу: `result` — значення, `error` — виняток. */
export class ServiceEventReader<T> {
  private result: T | null = null;
  private failure: string | null = null;
  private readonly stderr: string[] = [];

  constructor(private readonly options: Pick<ServiceCallOptions, "onEvent" | "onLine">) {}

  get stderrTail(): string {
    return this.stderr.join("\n");
  }

  recentStderr(lines: number): string {
    return this.stderr.slice(-lines).join("\n");
  }

  readLine(raw: string): void {
    const trimmed = raw.trim();
    if (!trimmed) return;
    let event: PyEvent;
    try {
      event = JSON.parse(trimmed) as PyEvent;
    } catch {
      this.options.onLine?.(raw, "stdout");
      return;
    }

    if (event.event === "ping") return;
    if (event.event === "line") {
      this.readConsoleLine(event as { stream?: string; text?: unknown });
      return;
    }
    if (event.event === "result") this.result = event as unknown as T;
    if (event.event === "error") this.failure = String((event as { message?: unknown }).message ?? "");
    this.options.onEvent?.(event);
  }

  outcome(what: string): T {
    if (this.failure) throw new ProcError(this.failure, -1, this.stderrTail);
    if (this.result === null) throw new ProcError(`${what} не віддав подію result`, -1, this.stderrTail);
    return this.result;
  }

  /** Звичайні `print()` пакетів усередині сервісу приходять подіями `line`. */
  private readConsoleLine(event: { stream?: string; text?: unknown }): void {
    const stream = event.stream === "stderr" ? "stderr" : "stdout";
    const text = String(event.text ?? "");
    if (stream === "stderr") {
      this.stderr.push(text);
      if (this.stderr.length > STDERR_KEEP_LINES) this.stderr.shift();
    }
    this.options.onLine?.(text, stream);
  }
}
