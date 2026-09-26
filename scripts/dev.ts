/**
 * Розробка: сервер даних і інтерфейс із гарячим перезавантаженням.
 *
 * Відрізняється від `start.ts` двома речами, і обидві важливі. Сервер даних
 * тут перезапускається на кожній правці — а разом із ним обривається задача,
 * яка саме йде, тож для роботи з конвеєром годиться саме `start`. Інтерфейс,
 * навпаки, у цьому режимі збирає сторінку на першому ж відкритті, тому перший
 * перехід у кожен розділ повільний.
 */

import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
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

// Спільний словник обидві сторони читають зібраним, а в git його `dist` немає:
// без збірки тут нове поле договору не видно ні серверу, ні інтерфейсу.
const contracts = spawn("bun", ["run", "build"], {
  cwd: path.join(ROOT, "packages", "contracts"),
  stdio: "inherit",
  shell: true,
});
const built = await new Promise<number>((resolve) => contracts.on("exit", (c) => resolve(c ?? 1)));
if (built !== 0) process.exit(built);

for (const app of ["api", "web"] as const) {
  const child = spawn("bun", ["run", "dev"], {
    cwd: path.join(ROOT, "apps", app),
    stdio: "inherit",
    shell: true,
  });
  child.on("exit", (code) => stop(code ?? 0));
  children.push(child);
}
