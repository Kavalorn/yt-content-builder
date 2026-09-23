import { mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Тимчасова тека Remotion — на робочому диску, а не в системному `%TEMP%`.
 *
 * Remotion розкладає в тимчасовій теці все проміжне: витягнуті доріжки, скрипт
 * фільтра, зведений `merged.wav`, бандл вебпака. Теку під зведення він створює
 * на початку рендера, а пише в неї аж наприкінці — тобто півгодини вона стоїть
 * порожня.
 *
 * Саме на цьому рендер і згорів: `C:` був забитий на 96%, Storage Sense
 * увімкнений «під час нестачі місця на диску» з галочкою «видаляти тимчасові
 * файли, які не використовуються моїми додатками», — і посеред роботи він
 * прибрав ту порожню теку як нікому не потрібну. За вісім хвилин ffmpeg домішав
 * доріжки, пішов писати результат і не знайшов, куди: `No such file or
 * directory`, код -2, увесь рендер під три чверті години — на смітник.
 *
 * Тому TEMP для всього, що запускає Remotion, вказує сюди: `out/` лежить на
 * тому ж диску, що й самі відео, місця там достатньо, а прибиральник Windows
 * туди не заглядає.
 *
 * Своя в кожної відео-аппи: `out/` у них різні, і рендер одного каналу не має
 * прибирати за іншим.
 */
export const remotionTemp = (app: { out: string }): string => path.join(app.out, ".tmp");

/**
 * Оточення для процесів Remotion.
 *
 * `os.tmpdir()` на Windows бере `TEMP`, тож підміна цих двох змінних розвертає
 * і сам CLI, і його дітей — headless-Chrome та ffmpeg із компоузитора.
 */
export function remotionEnv(app: { out: string }): NodeJS.ProcessEnv {
  const dir = remotionTemp(app);
  mkdirSync(dir, { recursive: true });
  return { ...process.env, TEMP: dir, TMP: dir };
}

/** Скільки чекати, перш ніж вважати теку покинутою. */
const STALE_MS = 24 * 60 * 60 * 1000;

/**
 * Прибирання за перерваними прогонами.
 *
 * За собою Remotion прибирає сам, але рендер, який упав чи якого спинили,
 * лишає сотні мегабайт wav. У системному `%TEMP%` їх рано чи пізно зносила
 * Windows; тут не зносить ніхто, тож це доводиться робити самим.
 *
 * Викликається тільки з кроку рендера — він перед стартом гасить studio, а це
 * єдиний процес Remotion, який живе довше за добу й міг би тримати теку,
 * котра за віком уже здається покинутою.
 */
export function sweepRemotionTemp(app: { out: string }): string[] {
  const dropped: string[] = [];
  const dir = remotionTemp(app);
  let entries: string[];

  try {
    entries = readdirSync(dir);
  } catch {
    return dropped;
  }

  for (const name of entries) {
    const target = path.join(dir, name);
    try {
      if (Date.now() - statSync(target).mtimeMs < STALE_MS) continue;
      rmSync(target, { recursive: true, force: true });
      dropped.push(name);
    } catch {
      /* не віддається — не привід валити рендер, спробуємо наступного разу */
    }
  }

  return dropped;
}
