import { mkdir, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import type { Upload } from "../../../platform/upload";
import { thumbRefsDir } from "../../../platform/config";
import { bfile, bwrite } from "../../../platform/bunfile";

/**
 * Еталони стилю мініатюр — маленький каталог файлів, і нічого більше.
 *
 * Живе окремим модулем, бо в нього два різні споживачі з різними потребами:
 * крок 7 у режимі `авто` хоче список шляхів, щоб віддати їх Клоду, а сторінка —
 * імена, розміри й можливість щось видалити. Тримати обидва погляди в кроці
 * означало б тягнути в пайплайн знання про те, як влаштована сторінка.
 *
 * Порядок — за іменем, і це не дрібниця: у промпт іде лише перша четвірка (далі
 * платиш токенами за кожну картинку), тож іменем і вирішують, що саме побачить
 * модель. Тому завантаження зберігає ім'я файлу, а не вигадує своє.
 */

/** Скільки еталонів реально доїжджає до моделі. */
export const REFS_LIMIT = 4;

const IMAGE = /\.(png|jpe?g|webp)$/i;

export type ThumbRef = {
  name: string;
  path: string;
  bytes: number;
  /** Чи потрапляє цей файл у промпт — тобто чи він у першій четвірці. */
  used: boolean;
};

/**
 * Ім'я файлу, яким безпечно адресувати щось у теці.
 *
 * Через це ім'я приходить і видалення, тож тут не косметика: `..\..\config.json`
 * у назві — це вихід із теки, а `path.basename` його зрізає.
 */
export function safeRefName(raw: string): string | null {
  const name = path.basename(raw).trim();
  if (!name || name.startsWith(".") || !IMAGE.test(name)) return null;
  return name;
}

export async function listThumbRefs(): Promise<ThumbRef[]> {
  let names: string[];
  try {
    names = (await readdir(thumbRefsDir)).filter((n) => IMAGE.test(n)).sort();
  } catch {
    return [];
  }

  return Promise.all(
    names.map(async (name, i) => {
      const full = path.join(thumbRefsDir, name);
      const bytes = await stat(full)
        .then((s) => s.size)
        .catch(() => 0);
      return { name, path: full, bytes, used: i < REFS_LIMIT };
    }),
  );
}

/**
 * Покласти файл у теку еталонів.
 *
 * Ім'я лишається таким, яким його дали, — саме ним керують порядком. Збіг імен
 * не перезаписує мовчки: до назви дописується число, бо еталон, який зник під
 * однойменним, помітили б не одразу, а вже за виглядом чужої мініатюри.
 */
export async function saveThumbRef(file: Upload): Promise<ThumbRef> {
  const name = safeRefName(file.name);
  if (!name) throw new Error("еталон має бути png, jpg або webp");

  await mkdir(thumbRefsDir, { recursive: true });

  const ext = path.extname(name);
  const base = name.slice(0, name.length - ext.length);

  let unique = name;
  for (let i = 2; await bfile(path.join(thumbRefsDir, unique)).exists(); i++) {
    unique = `${base}-${i}${ext}`;
  }

  const full = path.join(thumbRefsDir, unique);
  await bwrite(full, file.bytes);

  const all = await listThumbRefs();
  return all.find((r) => r.name === unique) ?? { name: unique, path: full, bytes: file.size, used: false };
}

export async function removeThumbRef(rawName: string): Promise<boolean> {
  const name = safeRefName(rawName);
  if (!name) return false;

  try {
    await unlink(path.join(thumbRefsDir, name));
    return true;
  } catch {
    return false;
  }
}
