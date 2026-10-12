import { inflateRawSync } from "node:zlib";

/**
 * Читач ZIP — рівно настільки, наскільки його потребує `.docx`.
 *
 * Документ Word — це zip із десятком XML усередині, і з них потрібні три-чотири.
 * Пакет на це не окупився б: центральний каталог, два методи стиснення
 * (без стиснення й deflate) і `zlib`, який і так є в Node.
 */

const END_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

/** Найкоротший можливий кінець архіву — без коментаря. */
const END_SIZE = 22;

/**
 * Більше один файл усередині документа не розпакується.
 *
 * Межа проти «zip-бомби»: кілобайти, що розгортаються в гігабайти. Текст
 * найтовщого звіту — одиниці мегабайтів XML.
 */
const UNPACKED_MAX = 100_000_000;

export class ZipError extends Error {
  override name = "ZipError";
}

/** Ім'я файлу в архіві → його вміст, розпакований на вимогу. */
export type ZipEntries = Map<string, () => Buffer>;

export function readZip(bytes: Buffer): ZipEntries {
  try {
    return entries(bytes);
  } catch (error) {
    if (error instanceof ZipError) throw error;
    // Обрізаний файл: зміщення в каталозі показують за його кінець.
    throw new ZipError("архів пошкоджений або обрізаний");
  }
}

function entries(bytes: Buffer): ZipEntries {
  const end = findEnd(bytes);
  const count = bytes.readUInt16LE(end + 10);
  let at = bytes.readUInt32LE(end + 16);

  const out: ZipEntries = new Map();
  for (let i = 0; i < count; i++) {
    if (bytes.readUInt32LE(at) !== CENTRAL_SIGNATURE) throw new ZipError("архів пошкоджений: зламаний каталог");
    const method = bytes.readUInt16LE(at + 10);
    const packed = bytes.readUInt32LE(at + 20);
    const nameLength = bytes.readUInt16LE(at + 28);
    const extraLength = bytes.readUInt16LE(at + 30);
    const commentLength = bytes.readUInt16LE(at + 32);
    const local = bytes.readUInt32LE(at + 42);
    const name = bytes.toString("utf8", at + 46, at + 46 + nameLength);
    at += 46 + nameLength + extraLength + commentLength;
    out.set(name, () => unpack(bytes, { name, method, packed, local }));
  }
  return out;
}

/** Кінець архіву шукається з хвоста: за ним може йти коментар до 64 КБ. */
function findEnd(bytes: Buffer): number {
  if (bytes.length < END_SIZE) throw new ZipError("це не zip");
  const stop = Math.max(0, bytes.length - END_SIZE - 0xffff);
  for (let i = bytes.length - END_SIZE; i >= stop; i--) {
    if (bytes.readUInt32LE(i) === END_SIGNATURE) return i;
  }
  throw new ZipError("це не zip");
}

function unpack(bytes: Buffer, entry: { name: string; method: number; packed: number; local: number }): Buffer {
  const { name, method, packed, local } = entry;
  if (bytes.readUInt32LE(local) !== LOCAL_SIGNATURE) throw new ZipError(`${name}: архів пошкоджений`);
  // Розміри беруться з каталогу: у локальному заголовку вони бувають нулями,
  // коли архіватор дописав їх уже після даних.
  const start = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
  const data = bytes.subarray(start, start + packed);
  if (method === 0) return data;
  if (method === 8) {
    try {
      return inflateRawSync(data, { maxOutputLength: UNPACKED_MAX });
    } catch {
      throw new ZipError(`${name}: не розпаковується`);
    }
  }
  throw new ZipError(`${name}: стиснення ${method} не підтримується`);
}
