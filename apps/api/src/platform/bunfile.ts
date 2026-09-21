import { createReadStream } from "node:fs";
import { open, readFile, stat, writeFile, type FileHandle } from "node:fs/promises";
import { statSync } from "node:fs";
import { Readable } from "node:stream";

/**
 * `Bun.file` і `Bun.write` на Node.
 *
 * Перенесений код працює з файлами в стилі Bun: `bfile(p).exists()`,
 * `.text()`, `.size` без `await`. Переписувати дев'яносто таких місць на
 * `fs/promises` — це дев'яносто нагод помилитись у коді, який сьогодні
 * працює; натомість тут лежить рівно той самий інтерфейс.
 *
 * Шар тимчасовий: коли контексти переїдуть на порти й адаптери, робота з
 * файлами стане явною частиною адаптерів, і він зникне.
 */

export class BunFileSlice {
  constructor(
    private readonly path: string,
    private readonly start: number,
    private readonly end: number,
  ) {}

  get size(): number {
    return Math.max(0, this.end - this.start);
  }

  async bytes(): Promise<Uint8Array> {
    let handle: FileHandle | null = null;
    try {
      handle = await open(this.path, "r");
      const buffer = Buffer.allocUnsafe(this.size);
      const { bytesRead } = await handle.read(buffer, 0, this.size, this.start);
      return new Uint8Array(buffer.buffer, buffer.byteOffset, bytesRead);
    } finally {
      await handle?.close();
    }
  }

  async arrayBuffer(): Promise<ArrayBuffer> {
    const bytes = await this.bytes();
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  }

  async text(): Promise<string> {
    return Buffer.from(await this.bytes()).toString("utf8");
  }
}

export class BunFile {
  constructor(readonly name: string) {}

  /**
   * Розмір без `await` — як у Bun. Файлу може не бути: там це нуль, а не виняток,
   * і на цьому тримаються перевірки на кшталт «файл порожній або відсутній».
   */
  get size(): number {
    try {
      return statSync(this.name).size;
    } catch {
      return 0;
    }
  }

  async exists(): Promise<boolean> {
    try {
      return (await stat(this.name)).isFile();
    } catch {
      return false;
    }
  }

  async stat() {
    return stat(this.name);
  }

  async text(): Promise<string> {
    return readFile(this.name, "utf8");
  }

  async json<T = unknown>(): Promise<T> {
    return JSON.parse(await this.text()) as T;
  }

  async bytes(): Promise<Uint8Array> {
    return new Uint8Array(await readFile(this.name));
  }

  async arrayBuffer(): Promise<ArrayBuffer> {
    const buffer = await readFile(this.name);
    return buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    ) as ArrayBuffer;
  }

  /** Веб-потік: перенесений код читає стрічку сесії через `TextDecoder`. */
  stream(): ReadableStream<Uint8Array> {
    return Readable.toWeb(createReadStream(this.name)) as ReadableStream<Uint8Array>;
  }

  slice(start = 0, end?: number): BunFileSlice {
    return new BunFileSlice(this.name, start, end ?? this.size);
  }
}

export function bfile(path: string): BunFile {
  return new BunFile(path);
}

type Writable = string | ArrayBuffer | ArrayBufferView | Blob;

/** `Bun.write`: рядок, байти або завантажений `File` з форми. */
export async function bwrite(path: string, data: Writable): Promise<number> {
  if (typeof data === "string") {
    await writeFile(path, data, "utf8");
    return Buffer.byteLength(data);
  }
  if (data instanceof Blob) {
    const bytes = Buffer.from(await data.arrayBuffer());
    await writeFile(path, bytes);
    return bytes.byteLength;
  }
  const bytes = ArrayBuffer.isView(data)
    ? Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    : Buffer.from(data);
  await writeFile(path, bytes);
  return bytes.byteLength;
}
