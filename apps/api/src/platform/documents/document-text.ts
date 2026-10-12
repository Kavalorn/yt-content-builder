import path from "node:path";
import type { Upload } from "../upload";
import { docxText } from "./docx";
import { pdfText } from "./pdf";

/**
 * Документ → текст: звіт дослідження, з якого пишеться відео.
 *
 * Звіт приходить файлом — Word чи PDF із Gemini Deep Research, або вже
 * текстом. Далі він живе лише текстом: його читає модель, що складає назви, і
 * модель, що пише сценарій, і обом потрібні слова, а не верстка.
 */

export type DocumentKind = "docx" | "pdf" | "text";

export type DocumentText = {
  kind: DocumentKind;
  text: string;
  /** Назва з властивостей файлу чи перший заголовок; `null` — немає ні того, ні того. */
  title: string | null;
  /** Текст довший за межу — обрізано. */
  clipped: boolean;
};

export class DocumentError extends Error {
  override name = "DocumentError";
}

export const DOCUMENT_EXTS = [".docx", ".pdf", ".md", ".txt"];

/** Звіт на сотню сторінок із картинками — десятки мегабайтів; більше — щось не те. */
export const DOCUMENT_MAX_BYTES = 50_000_000;

/**
 * Найдовший текст, який має сенс давати моделі: це вже сотня сторінок. Довше —
 * не звіт до одного відео, а книжка, і модель однаково не прочитає його цілком.
 */
export const DOCUMENT_MAX_CHARS = 400_000;

const CLIP_MARK = "\n\n[…далі обрізано]";

const startsWith = (bytes: Buffer, magic: number[]) => magic.every((b, i) => bytes[i] === b);
const ZIP = [0x50, 0x4b, 0x03, 0x04];
const PDF = [0x25, 0x50, 0x44, 0x46];
/** Старий бінарний `.doc` (OLE): усередині не XML, а файлова система Word 97. */
const OLE = [0xd0, 0xcf, 0x11, 0xe0];

function kindOf(file: Upload): DocumentKind {
  const ext = path.extname(file.name).toLowerCase();
  // Вміст важить більше за розширення: «звіт.pdf», що насправді docx, — не відмова.
  if (startsWith(file.bytes, PDF)) return "pdf";
  if (startsWith(file.bytes, ZIP)) {
    if (ext === ".docx" || ext === "") return "docx";
    throw new DocumentError(`${ext} не підтримується — потрібен .docx, .pdf, .md чи .txt`);
  }
  if (startsWith(file.bytes, OLE)) throw new DocumentError("старий формат .doc — збережіть його як .docx або PDF");
  if (ext === ".md" || ext === ".txt" || ext === "") return "text";
  throw new DocumentError(`${ext} не підтримується — потрібен .docx, .pdf, .md чи .txt`);
}

/** Однакові переноси, без хвостових пробілів і без стіни з порожніх рядків. */
function tidy(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/ /g, " ")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function documentText(file: Upload): Promise<DocumentText> {
  if (file.bytes.length === 0) throw new DocumentError("файл порожній");
  if (file.bytes.length > DOCUMENT_MAX_BYTES) {
    throw new DocumentError(`файл завеликий: ${Math.round(file.bytes.length / 1e6)} МБ, межа — ${DOCUMENT_MAX_BYTES / 1e6} МБ`);
  }

  const kind = kindOf(file);
  const got = await read(kind, file.bytes);
  const text = tidy(got.text);
  if (!text) {
    throw new DocumentError(
      kind === "pdf" ? "у PDF немає тексту — схоже, це скан; потрібен PDF із текстом або .docx" : "у файлі немає тексту",
    );
  }

  const clipped = text.length > DOCUMENT_MAX_CHARS;
  return {
    kind,
    text: clipped ? `${text.slice(0, DOCUMENT_MAX_CHARS)}${CLIP_MARK}` : text,
    title: got.title,
    clipped,
  };
}

async function read(kind: DocumentKind, bytes: Buffer): Promise<{ text: string; title: string | null }> {
  try {
    if (kind === "docx") return docxText(bytes);
    if (kind === "pdf") return await pdfText(bytes);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    throw new DocumentError(`${kind === "pdf" ? "PDF" : "документ Word"} не читається: ${why}`);
  }
  const text = bytes.toString("utf8").replace(/^﻿/, "");
  const heading = /^#\s+(.+)$/m.exec(text);
  return { text, title: heading ? heading[1]!.trim() : null };
}
