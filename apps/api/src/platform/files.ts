import { createReadStream, statSync } from "node:fs";
import { open, readFile, writeFile as write, stat } from "node:fs/promises";
import { Readable } from "node:stream";

/**
 * Файли — вісьмома функціями.
 *
 * Тут стояв шар сумісності з `Bun.file`: перенесений із Bun код звертався до
 * файлів методами обгортки — «існує», «текст», «розмір без await», — і
 * переписувати це в один день із переходом на Node означало б дев'яносто нагод
 * помилитись у коді, який тоді щойно поїхав. Шар своє відпрацював: виклики
 * стали звичайними, а Bun лишився там, де він і є рантаймом, — у скриптах
 * запуску.
 *
 * Дві звички з Bun збережені навмисно, бо на них тримаються перевірки по
 * всьому конвеєру:
 *
 *   `exists` — це «є файл», а не «є що-небудь»: тека з такою назвою дає `false`.
 *   `fileSize` — нуль замість винятку, коли файлу немає. Кроки питають розмір,
 *   щоб вирішити «зроблено чи ні», і відсутній файл там означає «ні».
 */

/** Чи є ФАЙЛ за цим шляхом. Тека — ні. */
export async function exists(target: string): Promise<boolean> {
  try {
    return (await stat(target)).isFile();
  } catch {
    return false;
  }
}

export async function readText(target: string): Promise<string> {
  return readFile(target, "utf8");
}

export async function readJson<T = unknown>(target: string): Promise<T> {
  return JSON.parse(await readText(target)) as T;
}

export async function readBytes(target: string): Promise<Uint8Array> {
  return new Uint8Array(await readFile(target));
}

/**
 * Шматок файлу — без читання всього.
 *
 * Потрібен двом місцям, і обидва мають на те причину: заголовок WAV — це перший
 * кілобайт стоп'ятдесятимегабайтного треку, а вивантаження на YouTube іде
 * частинами по вісім мегабайтів, бо `fetch` у Node не приймає лінивий зріз
 * файлу тілом запиту.
 */
export async function readChunk(target: string, start: number, end: number): Promise<Uint8Array> {
  const length = Math.max(0, end - start);
  const handle = await open(target, "r");
  try {
    const buffer = Buffer.allocUnsafe(length);
    const { bytesRead } = await handle.read(buffer, 0, length, start);
    return new Uint8Array(buffer.buffer, buffer.byteOffset, bytesRead);
  } finally {
    await handle.close();
  }
}

/** Розмір без `await`; файлу немає — нуль, а не виняток. */
export function fileSize(target: string): number {
  try {
    return statSync(target).size;
  } catch {
    return 0;
  }
}

/**
 * Коли файл змінювали востаннє — мітка версії для адреси картинки.
 *
 * Шлях до головної мініатюри сталий, а файл за ним переписують: обмін із
 * варіантом тесту, своя картинка. Без мітки браузер показував би вчорашню.
 * Файлу немає — нуль.
 */
export function fileTime(target: string): number {
  try {
    return Math.round(statSync(target).mtimeMs);
  } catch {
    return 0;
  }
}

/** Веб-потік: стрічку сесії читають рядок за рядком через `TextDecoder`. */
export function openStream(target: string): ReadableStream<Uint8Array> {
  return Readable.toWeb(createReadStream(target)) as ReadableStream<Uint8Array>;
}

type Writable = string | ArrayBuffer | ArrayBufferView | Blob;

/** Записати рядок, байти або завантажений із форми файл. Повертає записане. */
export async function writeFile(target: string, data: Writable): Promise<number> {
  if (typeof data === "string") {
    await write(target, data, "utf8");
    return Buffer.byteLength(data);
  }
  if (data instanceof Blob) {
    const bytes = Buffer.from(await data.arrayBuffer());
    await write(target, bytes);
    return bytes.byteLength;
  }
  const bytes = ArrayBuffer.isView(data)
    ? Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    : Buffer.from(data);
  await write(target, bytes);
  return bytes.byteLength;
}
