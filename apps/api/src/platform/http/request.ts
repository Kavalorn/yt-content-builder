import type { Request } from "express";
import type { Upload } from "../upload";

/**
 * Дві дрібниці, без яких HTTP-шар щоразу пишеться по-різному.
 *
 * Обидві — про вхідні дані й нічий предмет: контекст, що розбирає форму з
 * картинкою, не має знати ні про `multer`, ні про те, чим `qs` у Express
 * відрізняється від `URLSearchParams`.
 */

/**
 * Параметри запиту так, як їх бачив Bun.
 *
 * Express розбирає рядок запиту через `qs` і на повторених ключах віддає
 * масив; код очікує перше значення рядком.
 */
export function qs(req: Request): URLSearchParams {
  const mark = req.originalUrl.indexOf("?");
  return new URLSearchParams(mark < 0 ? "" : req.originalUrl.slice(mark + 1));
}

/** Завантажений файл у вигляді, який розуміє решта коду. */
export function upload(file: Express.Multer.File | undefined): Upload | null {
  if (!file || !file.buffer?.length) return null;
  return { name: file.originalname, size: file.size, bytes: file.buffer };
}
