import { Injectable, Logger, type OnApplicationShutdown } from "@nestjs/common";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { config } from "../../../../platform/config";
import { ProcError } from "../../../../platform/process";
import { sleep } from "../../../../platform/runtime";
import { PythonServiceEndpoint } from "./python-service.endpoint";
import { SERVICES, type ServiceName } from "./python-service.types";

const START_TIMEOUT_MS = 180_000;
const TAIL_LINES = 200;
const DEFAULT_IDLE_UNLOAD_SEC = 900;

/**
 * Python-сервіси живуть довго й тримають модель між викликами. Сервіс
 * піднімається сам на першому виклику (`uv run` у його аппі) і живе, поки живе
 * сервер; запущений руками просто знаходиться на порту.
 */
@Injectable()
export class PythonServiceProcesses implements OnApplicationShutdown {
  private readonly procs = new Map<ServiceName, ChildProcess>();
  private readonly starting = new Map<ServiceName, Promise<void>>();
  /** Хвіст консолі — на випадок, коли сервіс упав, не встигнувши сказати `error`. */
  private readonly tails = new Map<ServiceName, string[]>();

  constructor() {
    // Діти не мають пережити сервер навіть при аварійному виході: інакше порт займе процес, про який ніхто не знає.
    process.once("exit", () => this.stopAll());
  }

  onApplicationShutdown(): void {
    this.stopAll();
  }

  isOwned(name: ServiceName): boolean {
    return this.procs.has(name);
  }

  tail(name: ServiceName, lines = 20): string {
    return (this.tails.get(name) ?? []).slice(-lines).join("\n");
  }

  async ensure(name: ServiceName): Promise<void> {
    if (await PythonServiceEndpoint.health(name)) return;
    const pending = this.starting.get(name);
    if (pending) return pending;

    const start = this.start(name).finally(() => this.starting.delete(name));
    this.starting.set(name, start);
    return start;
  }

  /** `uv run` тримає під собою python, а той — CUDA-воркери; звичайний kill лишає їх. */
  stop(name: ServiceName): void {
    const child = this.procs.get(name);
    this.procs.delete(name);
    if (!child?.pid) return;
    PythonServiceProcesses.killTree(child.pid, child);
  }

  stopAll(): void {
    for (const name of SERVICES) this.stop(name);
  }

  /** Сервіс, піднятий не нами: знаємо лише його pid зі здоров'я. */
  killForeign(pid: number): void {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(pid), "/f", "/t"], { windowsHide: true });
  }

  private async start(name: ServiceName): Promise<void> {
    const service = config.services[name];
    const args = [
      "run",
      "--frozen",
      "--project",
      PythonServiceEndpoint.app(name),
      "python",
      "-m",
      `${name}_service`,
      "--port",
      String(service.port),
      "--data",
      service.data,
      "--idle-unload-sec",
      String(service.idleUnloadSec ?? DEFAULT_IDLE_UNLOAD_SEC),
    ];
    const logger = new Logger(name);
    logger.log(`uv ${args.join(" ")}`);
    mkdirSync(service.data, { recursive: true });

    const child = spawn("uv", args, {
      // Пакети всередині (ACE-Step) пишуть `.cache/` відносно робочої теки — їй місце в даних, не в репозиторії.
      cwd: service.data,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
        PYTHONIOENCODING: "utf-8",
        // Тека даних — старий проєкт із ровесницею нашого пакета під тим самим іменем; імпорт має йти з установленого.
        PYTHONSAFEPATH: "1",
      },
      windowsHide: true,
    });
    this.procs.set(name, child);
    this.tails.set(name, []);
    this.pipeConsole(name, child, logger);
    child.on("exit", (code) => {
      if (this.procs.get(name) === child) this.procs.delete(name);
      logger.log(`сервіс завершився з кодом ${code}`);
    });

    const deadline = Date.now() + START_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (await PythonServiceEndpoint.health(name)) return;
      if (child.exitCode !== null) {
        throw new ProcError(`сервіс ${name} впав на старті:\n${this.tail(name)}`, child.exitCode, this.tail(name, TAIL_LINES));
      }
      await sleep(500);
    }
    this.stop(name);
    throw new ProcError(`сервіс ${name} не піднявся за три хвилини`, -1, this.tail(name, TAIL_LINES));
  }

  private pipeConsole(name: ServiceName, child: ChildProcess, logger: Logger): void {
    for (const stream of [child.stdout, child.stderr]) {
      stream?.setEncoding("utf8");
      let buffer = "";
      stream?.on("data", (chunk: string) => {
        buffer += chunk;
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines.filter((l) => l.trim())) {
          this.remember(name, line);
          logger.log(line);
        }
      });
    }
  }

  private remember(name: ServiceName, line: string): void {
    const tail = this.tails.get(name) ?? [];
    tail.push(line);
    if (tail.length > TAIL_LINES) tail.splice(0, tail.length - TAIL_LINES);
    this.tails.set(name, tail);
  }

  private static killTree(pid: number, child: ChildProcess): void {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(pid), "/f", "/t"], { windowsHide: true });
    else child.kill("SIGKILL");
  }
}
