import path from "node:path";

export type ThumbRef = {
  name: string;
  path: string;
  bytes: number;
};

const IMAGE = /\.(png|jpe?g|webp)$/i;

/**
 * Еталони мініатюр — картинки, які пісочниця дає моделям картинок референсами.
 * Порядок — за іменем.
 */
export class ThumbRefName {
  static isImage(name: string): boolean {
    return IMAGE.test(name);
  }

  /** Через це ім'я приходить і видалення: `..\..\config.json` зрізається до імені файлу. */
  static safe(raw: string): string | null {
    const name = path.basename(raw).trim();
    if (!name || name.startsWith(".") || !IMAGE.test(name)) return null;
    return name;
  }
}
