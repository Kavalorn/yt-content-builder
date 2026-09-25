import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Claude Code сам читає CLAUDE.md робочої теки як пам'ять проєкту, а pi — ні.
 * Без цього крок сцен порушив би правила репозиторію, жодного разу їх не побачивши.
 */
export class PiProjectMemory {
  static async systemPrompt(cwd: string, appended: string | undefined): Promise<string> {
    const memory = await PiProjectMemory.read(cwd);
    return [memory, appended].filter(Boolean).join("\n\n");
  }

  private static async read(cwd: string): Promise<string> {
    try {
      const text = await readFile(path.join(cwd, "CLAUDE.md"), "utf8");
      return `Below is CLAUDE.md, the constitution of the repository you are working in. Follow it.\n\n${text}`;
    } catch {
      return "";
    }
  }
}
