/**
 * Що не так із композицією сцен — для промпту лагодження.
 *
 * Джерел три, і модель має знати, яке саме: від цього залежить, що вона
 * перевірятиме, коли закінчить.
 *  - `lint` — eslint і tsc не пропускають код;
 *  - `registry` — лінт пройшов, але `Root.tsx` композицію не реєструє, тож кадр
 *    її не знайде (так буває, коли виклик обірвався перед останнім пунктом);
 *  - `error` — минулий захід кроку впав, і людина натиснула «Виправити»: текст
 *    помилки як є, найчастіше з рендеру кадру.
 */
export type SceneProblem = { source: "lint" | "registry" | "error"; text: string };

/** Довше модель не потребує: решта — список усіх композицій каналу й стек Remotion. */
const ERROR_MAX = 4000;

/** Кольори термінала: `\x1b[33m`. У панелі вони видні сміттям, моделі вони теж ні до чого. */
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;

export class SceneProblems {
  static registry(compositionId: string): SceneProblem {
    return {
      source: "registry",
      text: `src/Root.tsx has no <Composition id="${compositionId}">, so nothing can render this video.`,
    };
  }

  /** Помилка кроку з журналу — без кольорів термінала й не довша, ніж треба. */
  static fromStepError(error: string): SceneProblem {
    const clean = error.replace(ANSI, "").replace(/\r/g, "").trim();
    return { source: "error", text: clean.length <= ERROR_MAX ? clean : `${clean.slice(0, ERROR_MAX)}…` };
  }
}
