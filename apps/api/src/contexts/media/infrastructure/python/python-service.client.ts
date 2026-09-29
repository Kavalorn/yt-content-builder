import { Injectable, Logger } from "@nestjs/common";
import { PATIENT } from "../../../../platform/http";
import { ProcError } from "../../../../platform/process";
import { sleep } from "../../../../platform/runtime";
import { GpuLock } from "../../domain/gpu-lock";
import { PythonServiceEndpoint } from "./python-service.endpoint";
import { PythonServiceProcesses } from "./python-service.processes";
import {
  SERVICES,
  type PyEvent,
  type ServiceCallOptions,
  type ServiceName,
  type ServiceStatus,
} from "./python-service.types";
import { ServiceEventReader } from "./service-event.reader";

const CANCEL_GRACE_MS = 15_000;

/**
 * Виклик операції Python-сервісу. Відміну сервіс бачить як розрив з'єднання й
 * кидає задачу на найближчій точці; не відпустив відеокарту за 15 секунд —
 * процес перезапускається.
 */
@Injectable()
export class PythonServiceClient {
  private readonly gpu = new GpuLock();

  constructor(private readonly processes: PythonServiceProcesses) {}

  async status(): Promise<Record<ServiceName, ServiceStatus>> {
    const entries = await Promise.all(
      SERVICES.map(async (name): Promise<[ServiceName, ServiceStatus]> => {
        const url = PythonServiceEndpoint.url(name);
        const health = await PythonServiceEndpoint.health(name);
        return [name, health ? { ...health, url } : { ok: false, url }];
      }),
    );
    return Object.fromEntries(entries) as Record<ServiceName, ServiceStatus>;
  }

  async call<T = Record<string, unknown>>(
    name: ServiceName,
    op: string,
    body: Record<string, unknown>,
    options: ServiceCallOptions = {},
  ): Promise<T> {
    await this.processes.ensure(name);
    const release = options.gpu === false ? () => {} : await this.acquireGpu(name, op, options.onEvent);

    const controller = new AbortController();
    const onAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onAbort, { once: true });
    let timedOut = false;
    const timer = options.timeoutMs
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, options.timeoutMs)
      : null;

    const reader = new ServiceEventReader<T>(options);
    try {
      if (options.signal?.aborted) throw new ProcError("скасовано", -1, "");
      await this.stream(name, op, body, controller.signal, reader);
    } catch (error) {
      if (controller.signal.aborted) {
        await this.settleCancel(name);
        const why = timedOut ? `${name}/${op} не вклався у ${Math.round(options.timeoutMs! / 1000)} с` : "скасовано";
        throw new ProcError(why, -1, reader.stderrTail);
      }
      if (error instanceof ProcError) throw error;
      throw await this.connectionLost(name, op, error, reader);
    } finally {
      if (timer) clearTimeout(timer);
      options.signal?.removeEventListener("abort", onAbort);
      release();
    }

    return reader.outcome(`${name}/${op}`);
  }

  private async stream(
    name: ServiceName,
    op: string,
    body: Record<string, unknown>,
    signal: AbortSignal,
    reader: ServiceEventReader<unknown>,
  ): Promise<void> {
    const res = await fetch(`${PythonServiceEndpoint.url(name)}/run/${op}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
      // Node рве запит після п'яти хвилин тиші, а завантаження ваг із першою генерацією мовчить довше. Межу задає `timeoutMs`.
      dispatcher: PATIENT,
    } as unknown as RequestInit);

    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => "");
      throw new ProcError(PythonServiceClient.errorMessage(text) || `${name}/${op}: HTTP ${res.status}`, res.status, text);
    }

    const lines = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await lines.read();
      if (done) break;
      buffer += value;
      const complete = buffer.split("\n");
      buffer = complete.pop() ?? "";
      for (const line of complete) reader.readLine(line);
    }
    reader.readLine(buffer);
  }

  /**
   * З'єднання обірвалось без відміни. Код -1 — сервіс мертвий (OOM, збій CUDA),
   * і найкорисніше показати його консоль; -2 — живий, обірвався лише транспорт.
   */
  private async connectionLost(
    name: ServiceName,
    op: string,
    error: unknown,
    reader: ServiceEventReader<unknown>,
  ): Promise<ProcError> {
    await PythonServiceEndpoint.cancel(name);
    const alive = (await PythonServiceEndpoint.health(name, 1000)) !== null;
    const tail = reader.recentStderr(20) || this.processes.tail(name);
    return new ProcError(
      `${name}/${op}: ${alive ? "з'єднання з сервісом обірвалось" : "сервіс упав"}: ` +
        `${error instanceof Error ? error.message : String(error)}` +
        (tail ? `\n${tail}` : ""),
      alive ? -2 : -1,
      tail,
    );
  }

  /** Після відміни: дочекатись, поки сервіс кине задачу, або перезапустити його. */
  private async settleCancel(name: ServiceName): Promise<void> {
    await PythonServiceEndpoint.cancel(name);

    const deadline = Date.now() + CANCEL_GRACE_MS;
    while (Date.now() < deadline) {
      const health = await PythonServiceEndpoint.health(name, 1000);
      if (!health || !health.busy) return;
      await sleep(500);
    }

    new Logger(name).warn("задача не відпустила відеокарту за 15 с — перезапускаю сервіс");
    if (this.processes.isOwned(name)) {
      this.processes.stop(name);
      return;
    }
    const health = await PythonServiceEndpoint.health(name, 1000);
    if (health?.pid) this.processes.killForeign(health.pid);
  }

  /** Сусідні сервіси вивантажують моделі: Qwen3-TTS і ACE-Step разом у вісім гігабайтів не влазять. */
  private async acquireGpu(name: ServiceName, op: string, onEvent?: (e: PyEvent) => void): Promise<() => void> {
    const busy = this.gpu.holder();
    if (busy) onEvent?.({ event: "log", message: `чекаю на відеокарту — зараз на ній ${busy}`, level: "info" });

    const release = await this.gpu.acquire(`${name}/${op}`);
    await Promise.all(
      SERVICES.filter((other) => other !== name).map(async (other) => {
        const health = await PythonServiceEndpoint.health(other, 1000);
        if (!health?.loaded) return;
        try {
          await PythonServiceEndpoint.unload(other);
          onEvent?.({ event: "log", message: `${other}: модель вивантажено, щоб звільнити VRAM`, level: "info" });
        } catch {
          // Не вивантажився — задача все одно спробує.
        }
      }),
    );
    return release;
  }

  private static errorMessage(text: string): string {
    try {
      return String((JSON.parse(text) as { message?: unknown }).message ?? text);
    } catch {
      return text;
    }
  }
}
