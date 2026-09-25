import { spawn, type ChildProcess } from "node:child_process";

export class Shell {
  /**
   * `\"` — єдине екранування, яке однаково розуміють cmd.exe і sh. На Windows
   * `claude` — це `.cmd`, тож команда йде одним рядком під `shell`.
   */
  static quote(value: string): string {
    return `"${value.replaceAll('"', '\\"')}"`;
  }

  /** На Windows `claude` — обгортка над вузлом, і гасити треба все дерево. */
  static killTree(child: ChildProcess): void {
    if (child.pid === undefined || child.exitCode !== null) return;
    if (process.platform !== "win32") {
      child.kill("SIGKILL");
      return;
    }
    spawn("taskkill", ["/pid", String(child.pid), "/f", "/t"], { windowsHide: true }).on("error", () =>
      child.kill("SIGKILL"),
    );
  }
}
