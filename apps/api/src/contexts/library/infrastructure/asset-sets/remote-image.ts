import { publicUrlProblem } from "../../../../platform/net-guard";
import type { Upload } from "../../../../platform/upload";

/** Як браузер: частина CDN не віддає картинку тому, що на нього не схоже. */
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";
/** Без avif: CDN, що підбирає формат під `accept`, віддав би те, чого набір не бере. */
const ACCEPT = "image/svg+xml,image/webp,image/png,image/jpeg;q=0.9,*/*;q=0.5";
/** Людина чекає біля поля, куди кинула картинку. */
const TIMEOUT_MS = 20_000;
const MAX_REDIRECTS = 5;
const STEM_MAX = 60;

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** Розширення, яке в імені з адреси означає «це і є ім'я файлу», а не шлях сторінки. */
const IMAGE_EXT = /\.(svg|png|jpe?g|webp|gif|avif|bmp|ico)$/i;
/** Що стоїть перед `<svg`: пролог, коментарі, doctype. */
const SVG_PROLOG = /^(?:\s+|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>)*/i;

export type ImageExt = ".svg" | ".png" | ".jpg" | ".webp";

/**
 * Картинка з чужої сторінки — те, що перетягнули в набір із браузера.
 *
 * Файлу при цьому немає, є лише адреса, а браузеру чужий сайт картинку не
 * віддасть (CORS), тож забирає її сервер. Лише з публічних адрес, і кожен
 * крок переадресації перевіряється окремо — «302 на 127.0.0.1» не пройде.
 * Тип визначається за вмістом, а не за адресою чи заголовком: CDN охоче
 * віддає webp за адресою `.png` і `application/octet-stream` замість svg.
 */
export class RemoteImage {
  static async fetch(raw: string, hint: string, maxBytes: number): Promise<Upload> {
    let current = raw;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const problem = await publicUrlProblem(current);
      if (problem) throw new Error(problem);
      const url = new URL(current);
      const timeout = AbortSignal.timeout(TIMEOUT_MS);

      let res: Response;
      try {
        res = await fetch(url, {
          redirect: "manual",
          signal: timeout,
          // Захист від хотлінку пускає запити «зі свого ж сайту».
          headers: { "user-agent": USER_AGENT, accept: ACCEPT, referer: `${url.origin}/` },
        });
      } catch {
        throw new Error(
          timeout.aborted ? `${url.hostname} не відповів за ${TIMEOUT_MS / 1000} с` : `${url.hostname} недоступний`,
        );
      }

      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        await res.body?.cancel().catch(() => {});
        current = new URL(location, url).toString();
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        throw new Error(`${url.hostname} відповів ${res.status}`);
      }

      const bytes = await RemoteImage.read(res, maxBytes);
      const ext = RemoteImage.kind(bytes);
      if (!ext) {
        const type = res.headers.get("content-type")?.split(";")[0]?.trim() || "невідомий тип";
        throw new Error(`за адресою ${type}, а не svg, png, jpg чи webp`);
      }
      // Ім'я — з адреси, яку перетягнули: після переадресації там часто лише номер.
      const name = RemoteImage.fileName(new URL(raw), hint, ext);
      return { name, size: bytes.length, bytes };
    }
    throw new Error("забагато переадресацій");
  }

  /** Що це за картинка — за першими байтами. */
  static kind(bytes: Buffer): ImageExt | null {
    if (bytes.subarray(0, PNG.length).equals(PNG)) return ".png";
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return ".jpg";
    if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return ".webp";
    const head = bytes.toString("utf8", 0, 16_384).replace(/^﻿/, "").replace(SVG_PROLOG, "");
    return /^<svg[\s>]/i.test(head) ? ".svg" : null;
  }

  /**
   * Ім'я файлу: з назви з тексту беруться назви, за якими файл шукають, тож
   * воно має щось означати. Ім'я з адреси, коли там справжній файл
   * (`openai-logo.svg`); ні — підпис картинки на сторінці; ні — що лишилось.
   * Розширення — за вмістом.
   */
  static fileName(url: URL, hint: string, ext: ImageExt): string {
    const last = url.pathname.split("/").pop() ?? "";
    let decoded = last;
    try {
      decoded = decodeURIComponent(last);
    } catch {
      // Биті %-послідовності — лишається як є.
    }
    const stem = IMAGE_EXT.test(decoded)
      ? decoded.replace(IMAGE_EXT, "")
      : hint.trim() || decoded || url.hostname.replace(/^www\./, "");
    const clean = stem
      // Те, чого не терпить ім'я файлу на Windows, і керівні символи.
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, STEM_MAX)
      .replace(/^[.\s]+|[.\s]+$/g, "");
    return `${clean || "image"}${ext}`;
  }

  /** Тіло не довше за межу: більше — відмова, а не обрізана картинка. */
  private static async read(res: Response, maxBytes: number): Promise<Buffer> {
    const declared = Number(res.headers.get("content-length"));
    if (declared > maxBytes) {
      await res.body?.cancel().catch(() => {});
      throw RemoteImage.tooBig(maxBytes);
    }
    const reader = res.body?.getReader();
    if (!reader) return Buffer.alloc(0);

    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw RemoteImage.tooBig(maxBytes);
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  }

  private static tooBig(maxBytes: number): Error {
    return new Error(`картинка більша за ${Math.round(maxBytes / 1_000_000)} МБ`);
  }
}
