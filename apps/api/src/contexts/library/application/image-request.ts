import type { ImageShot } from "@ycb/contracts";
import { open, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { assetLibraryDir, defaultVideoApp, thumbRefsDir } from "../../../platform/config";
import { fitCover, shrinkToJpeg } from "../../../platform/ffmpeg";
import { ImageSize, type Pixels } from "../domain/image-size";

export type ImageParams = ImageShot["params"];
export type ImageOptions = Record<string, Record<string, unknown>>;
export type SavedFrame = {
  file: string;
  size: Pick<ImageShot, "width" | "height" | "native">;
  /** Модель намалювала іншу пропорцію — кадр лишився як є. */
  offAspect?: boolean;
};

/** Стеля Image API на референси в одному запиті. */
const MAX_REFS = 16;
/** Референс важчий за це їде зменшеним JPEG: base64 додає третину, а моделі досить і меншого. */
const REF_INLINE_BYTES = 2 * 1024 * 1024;
const REF_MAX_SIDE = 2048;
/** JPEG кладе розмір після EXIF і таблиць — із запасом на них. */
const HEADER_BYTES = 256 * 1024;
const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};
const REF_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};
/** Ці поля запит збирає сам — з форми чи шаблону їх не беремо. */
const RESERVED = new Set(["model", "prompt", "n", "stream", "input_references", "provider"]);
/** Ярус замість пікселів: `size: "2K"` — те саме, що `resolution`. */
const SIZE_TIER = /^(512|768|1K|2K|4K)$/i;

/**
 * Запит до моделі картинок і кадр із нього — спільне для пісочниці й кроку
 * мініатюри: однакові параметри мусять малювати однаково, хоч би звідки
 * прийшли.
 */
export class ImageRequest {
  /** Кадри пісочниці — тека на модель усередині. */
  static readonly LAB_DIR = path.join(defaultVideoApp.out, "thumbs", "_openrouter");

  /** Лише прості значення: тіло запиту йде до OpenRouter як є. */
  static clean(raw: Record<string, unknown> | undefined): ImageParams {
    const out: ImageParams = {};
    for (const [name, value] of Object.entries(raw ?? {})) {
      if (!/^[a-z0-9_]+$/i.test(name) || RESERVED.has(name)) continue;
      if (typeof value === "string" && value.trim()) out[name] = value.trim();
      if (typeof value === "number" && Number.isFinite(value)) out[name] = value;
      if (typeof value === "boolean") out[name] = value;
    }
    return out;
  }

  /**
   * `size` пікселями головний: OpenRouter відбиває запит, де поруч із ним
   * `aspect_ratio` чи `resolution` не збігаються, тож ці двоє мовчать.
   */
  static sized(params: ImageParams): { params: ImageParams; target: Pixels | null } {
    if (params.size === undefined) return { params, target: null };
    const target = ImageSize.parse(params.size);
    if (target) {
      const { aspect_ratio: _ratio, resolution: _resolution, ...rest } = params;
      return { params: { ...rest, size: ImageSize.format(target) }, target };
    }
    if (typeof params.size === "string" && SIZE_TIER.test(params.size)) return { params, target: null };
    throw new Error("розмір — ширина x висота, від 64 до 8192 пікселів");
  }

  /**
   * Референс — лише картинка з теки еталонів, кадрів пісочниці чи бібліотеки
   * наборів: інші файли машини сюди не їдуть. `extra` — теки, які називає сам
   * сервер (свої картинки задачі), а не шлях, що прийшов зі збереженого шаблону.
   */
  static refs(raw: unknown, extra: string[] = []): string[] {
    if (raw === undefined || raw === null) return [];
    if (!Array.isArray(raw)) throw new Error("референси — список шляхів");
    const roots = [thumbRefsDir, ImageRequest.LAB_DIR, assetLibraryDir, ...extra];
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item !== "string" || !item.trim()) continue;
      const full = path.resolve(item);
      const inside = roots.some((root) => {
        const rel = path.relative(root, full);
        return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
      });
      if (!inside || !REF_TYPES[path.extname(full).toLowerCase()]) {
        throw new Error(`референс поза еталонами, кадрами пісочниці й бібліотекою: ${path.basename(item)}`);
      }
      if (!out.includes(full)) out.push(full);
    }
    if (out.length > MAX_REFS) throw new Error(`не більше ${MAX_REFS} референсів за раз`);
    return out;
  }

  /** Параметри постачальника: ключі — прості імена, значення — те, що переживе JSON. */
  static options(raw: unknown): ImageOptions {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: ImageOptions = {};
    for (const [slug, values] of Object.entries(raw as Record<string, unknown>)) {
      if (!/^[a-z0-9._/-]+$/i.test(slug) || !values || typeof values !== "object" || Array.isArray(values)) continue;
      const kept: Record<string, unknown> = {};
      for (const [name, value] of Object.entries(values as Record<string, unknown>)) {
        if (!/^[a-z0-9_]+$/i.test(name) || value === undefined || value === null || value === "") continue;
        if (typeof value === "number" && !Number.isFinite(value)) continue;
        kept[name] = JSON.parse(JSON.stringify(value)) as unknown;
      }
      if (Object.keys(kept).length) out[slug] = kept;
    }
    return out;
  }

  /** Референс → адреса `data:` для тіла запиту. */
  static async inline(file: string, signal: AbortSignal): Promise<string> {
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) throw new Error(`немає референса: ${path.basename(file)}`);
    if (info.size <= REF_INLINE_BYTES) {
      const type = REF_TYPES[path.extname(file).toLowerCase()] ?? "image/png";
      return `data:${type};base64,${(await readFile(file)).toString("base64")}`;
    }
    const jpeg = await shrinkToJpeg(file, REF_MAX_SIDE, signal);
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  }

  /**
   * Кадр на диск. Попросили точні пікселі, а постачальник підігнав під свою
   * сітку — кадр зрізається до просимого, а віддане лишається в сайдкарі.
   * Інша пропорція не зрізається зовсім: зрізалось би по чверті згори й
   * знизу, а там якраз текст мініатюри. Зупинка сюди не доходить: за
   * картинку вже заплачено, її треба зберегти.
   */
  static async save(
    dir: string,
    stamp: string,
    image: { bytes: Buffer; mediaType: string },
    target: Pixels | null,
  ): Promise<SavedFrame> {
    const ext = EXT[image.mediaType] ?? "png";
    const got = ImageSize.read(image.bytes);
    const file = path.join(dir, `${stamp}.${ext}`);

    if (!target || !got || (got.width === target.width && got.height === target.height)) {
      await writeFile(file, image.bytes);
      return { file, size: got ?? {} };
    }
    if (!ImageSize.sameAspect(got, target)) {
      await writeFile(file, image.bytes);
      return { file, size: got, offAspect: true };
    }

    const native = path.join(dir, `${stamp}.native.${ext}`);
    // WebP ffmpeg пише, але PNG для мініатюри звичніший; JPEG лишається JPEG.
    const fitted = path.join(dir, `${stamp}.${ext === "jpg" ? "jpg" : "png"}`);
    await writeFile(native, image.bytes);
    try {
      await fitCover(native, fitted, target.width, target.height);
    } catch {
      // ffmpeg не впорався — краще віддане моделлю, ніж жодного.
      await writeFile(file, image.bytes);
      return { file, size: got };
    } finally {
      await rm(native, { force: true });
    }
    return { file: fitted, size: { ...target, native: got } };
  }

  /** Розмір із заголовка: розмір кадру лежить у перших кілобайтах, файл цілим читати ні до чого. */
  static async measure(file: string): Promise<Partial<Pixels>> {
    const handle = await open(file, "r").catch(() => null);
    if (!handle) return {};
    try {
      const head = Buffer.alloc(HEADER_BYTES);
      const { bytesRead } = await handle.read(head, 0, HEADER_BYTES, 0);
      return ImageSize.read(head.subarray(0, bytesRead)) ?? {};
    } finally {
      await handle.close();
    }
  }

  /** Рядок журналу про розмір кадру: що віддала модель і що з цього вийшло. */
  static sizeNote(saved: SavedFrame): string | null {
    if (!saved.size.width) return null;
    const got = `${saved.size.width}×${saved.size.height}`;
    if (saved.size.native) return `${saved.size.native.width}×${saved.size.native.height} → ${got}`;
    return saved.offAspect ? `${got} — не та пропорція, не обрізаю` : got;
  }

  /** «0» і «0.007», а не «0.0000» і «0.0070»: хвостові нулі читаються як точність, якої немає. */
  static usd(value: number): string {
    return String(Number(value.toFixed(4)));
  }

  /** `google/gemini-3.1-flash-image` → `google__gemini-3.1-flash-image`: тека на модель. */
  static folder(model: string): string {
    return model.replace(/[^a-z0-9._-]+/gi, "__");
  }
}
