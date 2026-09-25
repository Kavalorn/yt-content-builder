import { Injectable } from "@nestjs/common";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { exists } from "../../../../platform/files";
import { TranscriptDirectories } from "./transcript-directories";

/**
 * Правило, за яким Claude Code називає теку проєкту, ніде не зафіксоване,
 * тому файл шукається перебором тек і запам'ятовується.
 */
@Injectable()
export class SessionFileLocator {
  private readonly located = new Map<string, string>();

  async locate(sessionId: string): Promise<string | null> {
    const cached = this.located.get(sessionId);
    if (cached && (await exists(cached))) return cached;

    for (const candidate of await this.candidates(sessionId)) {
      if (await exists(candidate)) {
        this.located.set(sessionId, candidate);
        return candidate;
      }
    }
    return null;
  }

  private async candidates(sessionId: string): Promise<string[]> {
    const file = `${sessionId}.jsonl`;
    const projects = await readdir(TranscriptDirectories.CLAUDE_CODE, { withFileTypes: true }).catch(() => []);
    return [
      path.join(TranscriptDirectories.PI, file),
      ...projects.filter((e) => e.isDirectory()).map((e) => path.join(TranscriptDirectories.CLAUDE_CODE, e.name, file)),
    ];
  }
}
