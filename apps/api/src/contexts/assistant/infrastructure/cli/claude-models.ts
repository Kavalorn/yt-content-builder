import { spawn, type ChildProcess } from "node:child_process";
import { open, realpath, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { config } from "../../../../platform/config";
import { run } from "../../../../platform/process";
import { scanRegistry, type CliModel, type CliModels, type Registry } from "../../domain/claude-catalog";

/**
 * Що Claude Code знає про моделі — питанням до нього самого.
 *
 * Три звернення, і жодне не витрачає ліміту підписки: модель тут не
 * викликається ні разу.
 *
 *  1. Рукостискання `initialize` протоколу stream-json — те саме, яким Agent SDK
 *     дізнається `supportedModels()`, а меню `/model` будує свій список. CLI
 *     відповідає й чекає на повідомлення, якого ми не надсилаємо: закриваємо
 *     вхід, і він виходить. Сесії на диску від цього не лишається.
 *  2. `claude --version` — з якою версією маємо справу.
 *  3. Реєстр моделей, вшитий у сам виконуваний файл, — звідти ціни й вікна.
 *
 * Запуск — у тимчасовій теці: налаштування проєкту тут ні до чого, а робочий
 * каталог CLI визначає, куди він писав би свої сліди, якби писав.
 */

/** Одне екранування на обидві платформи — як і в самому виклику. */
const quote = (value: string) => `"${value.replaceAll('"', '\\"')}"`;

const bin = () => quote(config.claude.bin);

/** На Windows процес треба гасити деревом: `claude` — це обгортка над вузлом. */
function killTree(child: ChildProcess) {
  if (child.pid === undefined || child.exitCode !== null) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/f", "/t"], { windowsHide: true }).on("error", () =>
      child.kill("SIGKILL"),
    );
  } else {
    child.kill("SIGKILL");
  }
}

const listOf = (raw: unknown): CliModel[] =>
  Array.isArray(raw)
    ? raw.filter((m): m is CliModel => !!m && typeof (m as CliModel).value === "string")
    : [];

/**
 * Моделі, які Claude Code пропонує цьому акаунту.
 *
 * З відповіді береться лише потрібне: списки моделей і назва тарифу. Пошта
 * акаунта теж приходить, але нікуди не записується — вона тут ні до чого.
 */
export function askCliModels(timeoutMs = 45_000): Promise<CliModels> {
  return new Promise((resolve, reject) => {
    const command = [
      bin(),
      "-p",
      "--input-format stream-json",
      "--output-format stream-json",
      "--verbose",
      "--strict-mcp-config",
    ].join(" ");

    let child: ChildProcess;
    try {
      child = spawn(command, { shell: true, cwd: os.tmpdir(), windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
    } catch (error) {
      reject(error);
      return;
    }

    let pending = "";
    let stderr = "";
    let settled = false;

    const finish = (settle: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        child.stdin?.end();
      } catch {
        /* уже закритий */
      }
      killTree(child);
      settle();
    };

    const timer = setTimeout(
      () => finish(() => reject(new Error(`Claude Code не відповів за ${Math.round(timeoutMs / 1000)} с`))),
      timeoutMs,
    );

    child.stdout?.setEncoding("utf8");
    child.stdout?.on("data", (chunk: string) => {
      pending += chunk;
      let nl: number;
      while ((nl = pending.indexOf("\n")) >= 0) {
        const line = pending.slice(0, nl).trim();
        pending = pending.slice(nl + 1);
        if (!line.startsWith("{")) continue;

        let message: { type?: string; response?: Record<string, unknown> };
        try {
          message = JSON.parse(line);
        } catch {
          continue;
        }
        if (message.type !== "control_response") continue;

        const response = message.response ?? {};
        if (response.subtype !== "success") {
          const why = typeof response.error === "string" ? response.error : "відмова без пояснень";
          finish(() => reject(new Error(`Claude Code не дав списку моделей: ${why}`)));
          return;
        }

        const body = (response.response ?? {}) as Record<string, unknown>;
        const account = (body.account ?? {}) as Record<string, unknown>;
        finish(() =>
          resolve({
            models: listOf(body.models),
            unavailable: listOf(body.unavailable_models),
            plan: typeof account.subscriptionType === "string" ? account.subscriptionType : null,
          }),
        );
        return;
      }
    });

    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", (chunk: string) => {
      stderr = (stderr + chunk).slice(-2_000);
    });

    child.on("error", (error) => finish(() => reject(error)));
    child.on("close", (code) =>
      finish(() =>
        reject(
          new Error(
            `Claude Code вийшов (код ${code ?? "?"}) без списку моделей` +
              (stderr.trim() ? `: ${stderr.trim().split("\n").slice(-3).join(" ")}` : ""),
          ),
        ),
      ),
    );

    child.stdin?.write(
      JSON.stringify({ type: "control_request", request_id: "models", request: { subtype: "initialize", hooks: null } }) +
        "\n",
    );
  });
}

/** `2.1.270 (Claude Code)` → `2.1.270`; `null` — CLI не відповів. */
export async function cliVersion(): Promise<string | null> {
  try {
    const res = await run(`${bin()} --version`, undefined, { shell: true, timeoutMs: 30_000, cwd: os.tmpdir() });
    return res.stdout.match(/\d+\.\d+\.\d+/)?.[0] ?? null;
  } catch {
    return null;
  }
}

/** Файл, розміром схожий на CLI, а не на обгортку навколо нього. */
const BINARY_MIN_BYTES = 20 * 1024 * 1024;

/** Де обгортка npm тримає справжній виконуваний файл. */
function packageBinaries(dir: string): string[] {
  const pkg = ["node_modules", "@anthropic-ai", "claude-code", "bin"];
  return [
    path.join(dir, ...pkg, "claude.exe"),
    path.join(dir, ...pkg, "claude"),
    path.join(dir, "..", "lib", ...pkg, "claude.exe"),
    path.join(dir, "..", "lib", ...pkg, "claude"),
  ];
}

export type BinaryStamp = { file: string; size: number; mtimeMs: number };

/**
 * Сам виконуваний файл Claude Code — щоб прочитати з нього реєстр.
 *
 * `claude` у PATH буває різним: у встановленні через npm це обгортка, а файл
 * лежить у пакеті поруч; у рідному встановленні — посилання на версію. Тому
 * кожна знахідка розгортається до справжнього шляху, і береться перший файл,
 * схожий розміром на CLI.
 */
export async function locateCli(): Promise<BinaryStamp | null> {
  const finder = process.platform === "win32" ? "where" : "command -v";
  const found = await run(`${finder} ${bin()}`, undefined, { shell: true, timeoutMs: 15_000 }).catch(() => null);
  const candidates = (found?.stdout ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (path.isAbsolute(config.claude.bin)) candidates.unshift(config.claude.bin);

  for (const candidate of candidates) {
    const real = await realpath(candidate).catch(() => candidate);
    for (const file of [real, ...packageBinaries(path.dirname(real))]) {
      const info = await stat(file).catch(() => null);
      if (info?.isFile() && info.size > BINARY_MIN_BYTES) {
        return { file, size: info.size, mtimeMs: info.mtimeMs };
      }
    }
  }
  return null;
}

/**
 * Реєстр моделей — із самого файлу CLI.
 *
 * Файл важить понад двісті мегабайтів, тож читається шматками по 8 МБ із
 * перекриттям: цілим він зайняв би пам'ять сервера двічі — буфером і рядком.
 * Перекриття більше за будь-який об'єкт моделі, тож об'єкт, розрізаний краєм
 * шматка, цілим знайдеться в наступному.
 */
export async function readRegistry(file: string): Promise<Registry> {
  const registry: Registry = { models: [], tiers: {} };
  const CHUNK = 8 << 20;
  const OVERLAP = 64 << 10;

  const handle = await open(file, "r");
  try {
    const buf = Buffer.alloc(CHUNK + OVERLAP);
    let position = 0;
    let carry = 0;
    for (;;) {
      const { bytesRead } = await handle.read(buf, carry, CHUNK, position);
      if (bytesRead === 0) break;
      const size = carry + bytesRead;
      scanRegistry(buf.toString("latin1", 0, size), registry);
      position += bytesRead;
      carry = Math.min(OVERLAP, size);
      buf.copy(buf, 0, size - carry, size);
    }
  } finally {
    await handle.close();
  }
  return registry;
}

/**
 * `claude update` — той самий, яким CLI оновлюється сам.
 *
 * Установку він визначає сам (npm, рідна), тож тут лише запуск і хвіст
 * виводу. На Windows запущений `claude.exe` оновленню не заважає: старий файл
 * відсувається вбік, і виклик, що вже йде, доживає на ньому.
 */
export async function updateCli(): Promise<{ ok: boolean; output: string }> {
  try {
    const res = await run(`${bin()} update`, undefined, {
      shell: true,
      timeoutMs: 10 * 60_000,
      cwd: os.tmpdir(),
    });
    return { ok: res.code === 0, output: `${res.stdout}\n${res.stderr}`.trim() };
  } catch (error) {
    return { ok: false, output: error instanceof Error ? error.message : String(error) };
  }
}
