import { mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";

type AppOut = { out: string };

const STALE_MS = 24 * 60 * 60 * 1000;

/**
 * Тимчасова тека Remotion — у `out/` відео-аппи, а не в системному `%TEMP%`:
 * Storage Sense прибрав порожню теку зведення посеред рендера, і сорок хвилин
 * роботи пішли на смітник. Своя в кожної аппи — рендер одного каналу не прибирає за іншим.
 */
export class RemotionTemp {
  static dir(app: AppOut): string {
    return path.join(app.out, ".tmp");
  }

  /** `os.tmpdir()` бере `TEMP`, тож підміна розвертає і CLI, і його headless-Chrome та ffmpeg. */
  static env(app: AppOut): NodeJS.ProcessEnv {
    const dir = RemotionTemp.dir(app);
    mkdirSync(dir, { recursive: true });
    return { ...process.env, TEMP: dir, TMP: dir };
  }

  /**
   * Прибирання за перерваними прогонами. Кличеться лише з кроку рендера — він
   * перед стартом гасить Studio, єдиний процес, що живе довше доби.
   */
  static sweep(app: AppOut): string[] {
    const dir = RemotionTemp.dir(app);
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return [];
    }

    return entries.filter((name) => {
      const target = path.join(dir, name);
      try {
        if (Date.now() - statSync(target).mtimeMs < STALE_MS) return false;
        rmSync(target, { recursive: true, force: true });
        return true;
      } catch {
        return false;
      }
    });
  }
}
