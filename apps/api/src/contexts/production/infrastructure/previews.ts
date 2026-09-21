import { createHash } from "node:crypto";
import { mkdir, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { runOrThrow } from "../../../platform/process";
import { bfile } from "../../../platform/bunfile";

/**
 * Зменшені копії картинок для інтерфейсу.
 *
 * Кадри сцен віддає Remotion, і віддає їх у тому розмірі, у якому потім
 * рендерить, — 1920×1080 в PNG, по два мегабайти штука. Панель кроку показує їх
 * плиткою по 210 пікселів завширшки: шістнадцять кадрів одного відео — це
 * тридцять чотири мегабайти по мережі й сто тридцять мегабайт розпакованих
 * бітмапів у пам'яті вкладки заради картинок розміром із нігтик.
 *
 * Тому інтерфейс просить ширину (`&w=`), а сервер віддає зменшений JPEG —
 * приблизно сорок кілобайт. Оригінал нікуди не дівається: посилання без `w`
 * віддає його як і раніше, і саме він відкривається, коли кадр хочуть роздивитись.
 *
 * Копії лежать у тимчасовій теці ОС, а не поруч із оригіналом: це кеш, а не
 * артефакт задачі. Видалення теки нічого не ламає — наступний запит зробить її
 * наново. Ім'я несе час зміни оригіналу, тож перезнятий кадр не може прийти
 * зі старого файлу.
 */

const CACHE_DIR = path.join(tmpdir(), "yt-content-builder", "previews");

/** Ширини, які інтерфейс має право просити. Довільне число — це нескінченний кеш. */
const WIDTHS = [420, 840];

export const previewWidth = (raw: string | null): number | null => {
  const w = Number(raw);
  return WIDTHS.includes(w) ? w : null;
};

/*
 * Один ffmpeg на файл, а не на запит.
 *
 * Шістнадцять плиток стають шістнадцятьма запитами водночас, і без цього
 * першого разу вони запустили б шістнадцять процесів на ту саму картинку
 * стільки разів, скільки вкладок відкрито. Обіцянка живе рівно доти, доки
 * триває робота: далі файл уже на диску й другого разу не знадобиться.
 */
const inFlight = new Map<string, Promise<string>>();

async function shrink(src: string, dest: string, width: number): Promise<string> {
  await mkdir(CACHE_DIR, { recursive: true });
  // `-2` — висота за пропорцією, кратна двом: ffmpeg не любить непарних сторін.
  await runOrThrow("ffmpeg", ["-y", "-i", src, "-vf", `scale=${width}:-2`, "-q:v", "4", dest]);
  return dest;
}

/**
 * Шлях до зменшеної копії. Робиться раз, далі береться з диска.
 *
 * `null` означає «не вийшло» — не помилку сторінки: якщо ffmpeg спіткнувся об
 * якийсь файл, чесніше віддати оригінал, ніж показати порожню плитку.
 */
export async function preview(src: string, width: number): Promise<string | null> {
  try {
    const { mtimeMs } = await stat(src);
    const key = createHash("sha1")
      .update(`${path.resolve(src).toLowerCase()}|${Math.round(mtimeMs)}|${width}`)
      .digest("hex");

    const dest = path.join(CACHE_DIR, `${key}.jpg`);
    if (await bfile(dest).exists()) return dest;

    const running = inFlight.get(dest) ?? shrink(src, dest, width).finally(() => inFlight.delete(dest));
    inFlight.set(dest, running);
    return await running;
  } catch {
    return null;
  }
}
