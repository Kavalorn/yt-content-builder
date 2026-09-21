import { execFileSync } from "node:child_process";

/** `Bun.sleep`. */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * `Bun.which`: чи є така команда в PATH.
 *
 * Потрібно рівно в одному місці — перевірці оточення на старті, — тому
 * дешевше спитати саму систему, ніж тягнути залежність.
 */
export function which(command: string): string | null {
  try {
    const out = execFileSync(process.platform === "win32" ? "where" : "which", [command], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const first = out.split(/\r?\n/).find((line) => line.trim().length > 0);
    return first ? first.trim() : null;
  } catch {
    return null;
  }
}
