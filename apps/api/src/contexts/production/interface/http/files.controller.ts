import { All, Controller, Req, Res } from "@nestjs/common";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import type { Request, Response } from "express";
import { preview, previewWidth } from "../../infrastructure/previews";
import { bad } from "../../../../platform/http/errors";
import { isReadable } from "./shared";
import { qs } from "../../../../platform/http/request";

/** Тип за розширенням — рівно той набір, що зустрічається в проєктах. */
const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".flac": "audio/flac",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".tsx": "text/plain; charset=utf-8",
  ".ts": "text/plain; charset=utf-8",
  ".jsonl": "application/x-ndjson",
};

@Controller("api")
export class FilesController {
  /**
   * Файл із диска: кадр, звук, готове відео.
   *
   * `w` просить зменшену копію — нею живуть плитки кадрів, яким оригінал у два
   * мегабайти не потрібен (див. `previews.ts`).
   *
   * `v` у посиланні означає «це саме та версія файлу»: інтерфейс підставляє
   * туди час завершення кроку, тож адреса змінюється рівно тоді, коли крок
   * перезняли. Через це такий файл можна віддати назавжди. Решта віддається з
   * міткою: браузер питає, чи не змінилось, і на незмінному отримує порожню
   * відповідь замість чотирьохсот мегабайтів.
   */
  @All("file")
  async file(@Req() req: Request, @Res() res: Response) {
    const params = qs(req);
    const target = params.get("path");
    if (!target) throw bad("потрібен параметр path");
    if (!isReadable(target)) throw bad("шлях поза межами керованих проєктів", 403);

    const width = previewWidth(params.get("w"));
    const source = width ? ((await preview(target, width)) ?? target) : target;

    const info = await stat(source).catch(() => null);
    if (!info?.isFile()) throw bad("немає такого файлу", 404);

    const tag = `"${Math.round(info.mtimeMs).toString(36)}-${info.size.toString(36)}"`;
    const cache = params.has("v")
      ? "public, max-age=31536000, immutable"
      : "public, max-age=0, must-revalidate";

    res.setHeader("etag", tag);
    res.setHeader("cache-control", cache);
    res.setHeader("content-type", TYPES[path.extname(source).toLowerCase()] ?? "application/octet-stream");

    const range = req.headers.range;

    /*
     * Питання «чи не змінилось» не ставлять посеред перемотки: там браузер
     * просить шматок файлу, і порожня відповідь на це означала б програвач,
     * який мовчить.
     */
    if (!range && req.headers["if-none-match"] === tag) {
      res.status(304).end();
      return;
    }

    /*
     * Перемотка відео й звуку — це саме `Range`: без нього програвач мусив би
     * тягнути всі чотириста мегабайтів, щоб показати останню хвилину. Bun
     * різав файл сам, у Node це робиться тут.
     */
    const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
    if (match) {
      const startRaw = match[1];
      const endRaw = match[2];
      let start = startRaw ? Number(startRaw) : 0;
      let end = endRaw ? Number(endRaw) : info.size - 1;

      // `bytes=-500` — це останні п'ятсот байтів, а не «з нульового по 500».
      if (!startRaw && endRaw) {
        start = Math.max(0, info.size - Number(endRaw));
        end = info.size - 1;
      }

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= info.size) {
        res.status(416).setHeader("content-range", `bytes */${info.size}`).end();
        return;
      }

      end = Math.min(end, info.size - 1);
      res.status(206);
      res.setHeader("content-range", `bytes ${start}-${end}/${info.size}`);
      res.setHeader("accept-ranges", "bytes");
      res.setHeader("content-length", String(end - start + 1));
      createReadStream(source, { start, end }).pipe(res);
      return;
    }

    res.setHeader("accept-ranges", "bytes");
    res.setHeader("content-length", String(info.size));
    createReadStream(source).pipe(res);
  }
}
