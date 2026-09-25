import path from "node:path";

export type ThumbRef = {
  name: string;
  path: string;
  bytes: number;
  /** Чи в першій четвірці — лише вона доїжджає до моделі. */
  used: boolean;
};

const IMAGE = /\.(png|jpe?g|webp)$/i;

/**
 * Еталони стилю мініатюр. Порядок — за іменем: у промпт іде лише перша четвірка,
 * тож іменем і вирішують, що побачить модель.
 */
export class ThumbRefName {
  static readonly PROMPT_LIMIT = 4;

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
