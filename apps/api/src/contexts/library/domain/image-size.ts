export type Pixels = { width: number; height: number };

/** Межі, які має сенс просити в моделі: менше — не мініатюра, більше — не збере жоден постачальник. */
const MIN_SIDE = 64;
const MAX_SIDE = 8192;

/**
 * Розмір кадру: що просили в `size` і що модель віддала насправді.
 *
 * OpenRouter приймає `size` пікселями («1280x720») і підганяє під сітку
 * постачальника: 1280×720 приходить рівно, а 1000×700 — як 1232×864. Тож
 * віддане міряється із заголовка файлу, а не береться на віру.
 */
export class ImageSize {
  /** `"1280x720"` → пікселі; ярус (`"2K"`) чи сміття — `null`. */
  static parse(size: unknown): Pixels | null {
    if (typeof size !== "string") return null;
    const m = /^\s*(\d{2,5})\s*[x×]\s*(\d{2,5})\s*$/i.exec(size);
    if (!m) return null;
    const width = Number(m[1]);
    const height = Number(m[2]);
    const ok = (side: number) => side >= MIN_SIDE && side <= MAX_SIDE;
    return ok(width) && ok(height) ? { width, height } : null;
  }

  static format({ width, height }: Pixels): string {
    return `${width}x${height}`;
  }

  /**
   * Чи можна підігнати кадр до рамки, лише зрізавши краї. Сітка постачальника
   * зсуває пропорцію на відсоток-два (1232×864 на 1000×700) — це зріжеться
   * непомітно. Квадрат замість 16:9 — ні: зрізалось би по чверті згори й знизу,
   * а там якраз текст мініатюри.
   */
  static sameAspect(a: Pixels, b: Pixels, tolerance = 0.03): boolean {
    const ratio = a.width / a.height / (b.width / b.height);
    return Math.abs(ratio - 1) <= tolerance;
  }

  /** Розмір із заголовка PNG, JPEG чи WebP; інше (SVG) — `null`. */
  static read(bytes: Uint8Array): Pixels | null {
    return ImageSize.png(bytes) ?? ImageSize.jpeg(bytes) ?? ImageSize.webp(bytes);
  }

  private static png(b: Uint8Array): Pixels | null {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (b.length < 24 || signature.some((x, i) => b[i] !== x)) return null;
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return ImageSize.valid(view.getUint32(16), view.getUint32(20));
  }

  /** Шукаємо маркер SOFn: розмір кадру лежить у ньому, а до нього — таблиці й метадані. */
  private static jpeg(b: Uint8Array): Pixels | null {
    if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1]!;
      if (marker === 0xff) {
        i++;
        continue;
      }
      // Маркери без довжини: RSTn, SOI, TEM.
      if ((marker >= 0xd0 && marker <= 0xd8) || marker === 0x01) {
        i += 2;
        continue;
      }
      const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isFrame) return ImageSize.valid(view.getUint16(i + 7), view.getUint16(i + 5));
      i += 2 + view.getUint16(i + 2);
    }
    return null;
  }

  private static webp(b: Uint8Array): Pixels | null {
    const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
    if (b.length < 30 || ascii(0, 4) !== "RIFF" || ascii(8, 12) !== "WEBP") return null;
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const chunk = ascii(12, 16);
    if (chunk === "VP8 ") {
      return ImageSize.valid(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    }
    if (chunk === "VP8L") {
      const [b0, b1, b2, b3] = [b[21]!, b[22]!, b[23]!, b[24]!];
      return ImageSize.valid(1 + (((b1 & 0x3f) << 8) | b0), 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)));
    }
    if (chunk === "VP8X") {
      const u24 = (at: number) => b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16);
      return ImageSize.valid(1 + u24(24), 1 + u24(27));
    }
    return null;
  }

  private static valid(width: number, height: number): Pixels | null {
    return width > 0 && height > 0 ? { width, height } : null;
  }
}
