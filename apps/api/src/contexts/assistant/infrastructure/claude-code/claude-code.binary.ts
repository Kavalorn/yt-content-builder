import { Injectable } from "@nestjs/common";
import { open, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { config } from "../../../../platform/config";
import { run } from "../../../../platform/process";
import { ClaudeRegistryScanner, type ClaudeRegistry } from "../../domain/claude-code/claude-registry";
import type { BinaryStamp } from "../../domain/claude-code/cli-models";
import { Shell } from "./shell";

/** Розмір справжнього CLI, а не обгортки навколо нього. */
const BINARY_MIN_BYTES = 20 * 1024 * 1024;
const CHUNK_BYTES = 8 << 20;
/** Більше за будь-який об'єкт моделі: розрізаний краєм шматка знайдеться цілим у наступному. */
const OVERLAP_BYTES = 64 << 10;

/** Виконуваний файл Claude Code і реєстр моделей, вшитий у нього. */
@Injectable()
export class ClaudeCodeBinary {
  /**
   * `claude` у PATH — то обгортка npm, то посилання на версію. Кожна знахідка
   * розгортається до справжнього шляху, і береться перший файл розміром із CLI.
   */
  async locate(): Promise<BinaryStamp | null> {
    for (const candidate of await ClaudeCodeBinary.candidates()) {
      const real = await realpath(candidate).catch(() => candidate);
      for (const file of [real, ...ClaudeCodeBinary.packagedNear(path.dirname(real))]) {
        const info = await stat(file).catch(() => null);
        if (info?.isFile() && info.size > BINARY_MIN_BYTES) {
          return { file, size: info.size, mtimeMs: info.mtimeMs };
        }
      }
    }
    return null;
  }

  /** Файл важить сотні мегабайтів, тому читається шматками, а не цілим. */
  async readRegistry(file: string): Promise<ClaudeRegistry> {
    const registry = ClaudeRegistryScanner.empty();
    const handle = await open(file, "r");
    try {
      const buffer = Buffer.alloc(CHUNK_BYTES + OVERLAP_BYTES);
      let position = 0;
      let carry = 0;
      for (;;) {
        const { bytesRead } = await handle.read(buffer, carry, CHUNK_BYTES, position);
        if (bytesRead === 0) break;
        const size = carry + bytesRead;
        ClaudeRegistryScanner.scan(buffer.toString("latin1", 0, size), registry);
        position += bytesRead;
        carry = Math.min(OVERLAP_BYTES, size);
        buffer.copy(buffer, 0, size - carry, size);
      }
    } finally {
      await handle.close();
    }
    return registry;
  }

  private static async candidates(): Promise<string[]> {
    const finder = process.platform === "win32" ? "where" : "command -v";
    const found = await run(`${finder} ${Shell.quote(config.claude.bin)}`, undefined, {
      shell: true,
      timeoutMs: 15_000,
    }).catch(() => null);
    const candidates = (found?.stdout ?? "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (path.isAbsolute(config.claude.bin)) candidates.unshift(config.claude.bin);
    return candidates;
  }

  private static packagedNear(dir: string): string[] {
    const pkg = ["node_modules", "@anthropic-ai", "claude-code", "bin"];
    return [
      path.join(dir, ...pkg, "claude.exe"),
      path.join(dir, ...pkg, "claude"),
      path.join(dir, "..", "lib", ...pkg, "claude.exe"),
      path.join(dir, "..", "lib", ...pkg, "claude"),
    ];
  }
}
