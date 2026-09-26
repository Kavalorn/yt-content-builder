/**
 * Запуск застосунку: сервер даних і інтерфейс.
 *
 * Раніше це був один процес, і `start.bat` умів усе сам. Тепер процесів два, і
 * між ними є порядок: інтерфейс проводить `/api` до сервера даних, тож
 * піднімати його до того, як той відповідає, означало б показати порожні
 * екрани на перші секунди.
 *
 * Обидва йдуть зібраними, а не в режимі розробки: сторінка має відкриватись
 * одразу, а перезбирання під час роботи рвало б задачу, яка йде годинами. Для
 * розробки є `bun run dev`.
 *
 * Ctrl+C у вікні гасить обох: консоль передає сигнал усій групі, а те, що
 * сервер даних тримає (Python-сервіси, Remotion Studio), він прибирає сам.
 */

import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { networkInterfaces } from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const API = path.join(ROOT, "apps", "api");
const CONTRACTS = path.join(ROOT, "packages", "contracts");
const WEB = path.join(ROOT, "apps", "web");

const config = (await Bun.file(path.join(ROOT, "config.json")).json()) as {
  port: number;
  api?: { port: number };
};
const WEB_PORT = Number(process.env.PORT ?? config.port ?? 4321);
const API_PORT = config.api?.port ?? 4320;

/** Найсвіжіша правка в теці — щоб не перезбирати те, що не мінялось. */
function newest(dir: string): number {
  let latest = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    const at = statSync(path.join(entry.parentPath, entry.name)).mtimeMs;
    if (at > latest) latest = at;
  }
  return latest;
}

async function build(name: string, cwd: string, output: string, sources: string[]): Promise<void> {
  const built = existsSync(output) ? statSync(output).mtimeMs : 0;
  const changed = Math.max(...sources.map(newest));
  if (built && changed <= built) return;

  console.log(`збираю ${name}…`);
  const proc = spawn("bun", ["run", "build"], { cwd, stdio: "inherit", shell: true });
  const code = await new Promise<number>((resolve) => proc.on("exit", (c) => resolve(c ?? 1)));
  if (code !== 0) {
    console.error(`збірка ${name} не вдалась`);
    process.exit(code);
  }
}

const children: ChildProcess[] = [];
let stopping = false;

function stop(code: number): void {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.pid && !child.killed) {
      spawn("taskkill", ["/pid", String(child.pid), "/f", "/t"], { stdio: "ignore", shell: true });
    }
  }
  process.exit(code);
}

for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => stop(0));

function run(name: string, cmd: string, args: string[], cwd: string): void {
  const child = spawn(cmd, args, { cwd, stdio: "inherit", shell: true, windowsHide: true });
  child.on("exit", (code) => {
    if (code) console.error(`[${name}] вийшов із кодом ${code}`);
    stop(code ?? 0);
  });
  children.push(child);
}

// ── збірка ──────────────────────────────────────────────────────────────────

// Спільний словник — першим: обидві сторони читають його зібраним (`dist`), а
// його в git немає. Без цього кроку нове поле договору доходило б до сервера
// лише після ручного `bun run build` у пакеті — і збірка падала б на ньому.
// Правка словника перезбирає й обидві сторони: їхні власні теки могли не
// змінитись, а зібране в них — уже застаріле.
const SHARED = path.join(CONTRACTS, "src");
await build("спільний словник", CONTRACTS, path.join(CONTRACTS, "dist", "index.js"), [SHARED]);
await build("сервер даних", API, path.join(API, "dist", "main.js"), [path.join(API, "src"), SHARED]);
await build("інтерфейс", WEB, path.join(WEB, ".next", "BUILD_ID"), [
  path.join(WEB, "src"),
  path.join(WEB, "app"),
  SHARED,
]);

// ── запуск ──────────────────────────────────────────────────────────────────

run("api", "node", ["dist/main.js"], API);

let ready = false;
for (let i = 0; i < 120 && !ready; i++) {
  ready = await fetch(`http://127.0.0.1:${API_PORT}/api/health`)
    .then((r) => r.ok)
    .catch(() => false);
  if (!ready) await Bun.sleep(500);
}

if (!ready) {
  console.error("сервер даних не піднявся за хвилину");
  stop(1);
}

// Слухає всі інтерфейси: сторінку відкривають і з телефона в тій же мережі.
run("web", "bun", ["run", "start"], WEB);

console.log(`\n  локально: http://localhost:${WEB_PORT}/`);
for (const ifaces of Object.values(networkInterfaces())) {
  for (const iface of ifaces ?? []) {
    if (iface.family === "IPv4" && !iface.internal) {
      console.log(`  у мережі: http://${iface.address}:${WEB_PORT}/`);
    }
  }
}
