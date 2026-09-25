import { Injectable } from "@nestjs/common";
import type { SessionEntry, SessionPage } from "@ycb/contracts";
import { fileSize, openStream } from "../../../../platform/files";
import type { SessionPageRequest, SessionTranscripts } from "../../domain/ports/session-transcripts.port";
import { SessionFileLocator } from "./session-file.locator";
import { TranscriptEntryParser } from "./transcript-entry.parser";

const DEFAULT_LIMIT = 400;
const MAX_LIMIT = 1000;

/**
 * Стрічки бувають по 70 МБ, тож файл ніколи не читається цілим: рядки йдуть
 * потоком, а в пам'яті лишається лише вікно з останніх `limit` записів.
 */
@Injectable()
export class FileSessionTranscripts implements SessionTranscripts {
  constructor(private readonly locator: SessionFileLocator) {}

  locate(sessionId: string): Promise<string | null> {
    return this.locator.locate(sessionId);
  }

  /** `before` — індекс, лівіше якого гортаємо в минуле; без нього — найсвіжіше. */
  async read(sessionId: string, request: SessionPageRequest): Promise<SessionPage | null> {
    const file = await this.locator.locate(sessionId);
    if (!file) return null;

    const limit = Math.min(Math.max(request.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const window: SessionEntry[] = [];
    let total = 0;

    for await (const line of FileSessionTranscripts.lines(file)) {
      const entry = TranscriptEntryParser.parse(line, total);
      if (!entry) continue;
      total += 1;
      if (request.before !== undefined && entry.i >= request.before) continue;
      window.push(entry);
      if (window.length > limit) window.shift();
    }

    return { sessionId, file, bytes: fileSize(file), total, from: window[0]?.i ?? 0, entries: window };
  }

  private static async *lines(file: string): AsyncGenerator<string> {
    const reader = openStream(file).getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      for (let nl = buffer.indexOf("\n"); nl !== -1; nl = buffer.indexOf("\n")) {
        yield buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
      }
    }
    if (buffer.trim()) yield buffer.trim();
  }
}
