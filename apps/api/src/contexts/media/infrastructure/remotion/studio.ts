import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { config, type VideoApp } from "../../../../platform/config";
import { singleton } from "../../../../platform/singleton";
import { remotionEnv } from "./temp";
import { exists, readText } from "../../../../platform/files";
import { sleep } from "../../../../platform/runtime";

/**
 * Перегляд усього відео до рендеру — вбудований Remotion Studio.
 *
 * Studio це той самий рушій, що й рендер, тільки живий: скрабінг по всій
 * тривалості, звук, миттєвий відгук на правку сцени. Ми піднімаємо його як
 * дочірній процес і показуємо в iframe — заголовків, що забороняють вбудування,
 * він не віддає, а глибоке посилання `/<CompositionId>` відкриває потрібну
 * композицію одразу.
 *
 * Екземпляр один на весь сервер, а не на задачу: другий процес лише з'їв би
 * ядра, які потрібні рендеру. Але відео-апп кілька — у кожного каналу своя, —
 * і Studio бачить лише ту, з якої його підняли. Тому він пам'ятає свою аппу, і
 * відео з іншої перепідіймає його там.
 */

type StudioState = {
  process: ChildProcess | null;
  startedAt: number | null;
  starting: Promise<string> | null;
  /** Корінь аппи, з якої піднято Studio. */
  root: string | null;
  /** Та сама аппа — так, як її пише база й бачить панель. */
  rel: string | null;
};

// Дочірній процес переживає перезавантаження модуля, тож і ручка до нього
// має пережити: інакше зупинити студію було б нічим.
const state = singleton<StudioState>("studio.state.v2", () => ({
  process: null,
  startedAt: null,
  starting: null,
  root: null,
  rel: null,
}));

export const studioUrl = () => `http://localhost:${config.studio.port}`;

async function isUp(timeoutMs = 1500): Promise<boolean> {
  try {
    const res = await fetch(studioUrl(), {
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function studioStatus(): Promise<{
  running: boolean;
  url: string;
  startedAt: number | null;
  app: string | null;
}> {
  const running = await isUp();
  return { running, url: studioUrl(), startedAt: state.startedAt, app: running ? state.rel : null };
}

/**
 * Які сцени згадані в `timeline.ts`, але не існують на диску.
 *
 * `Root.tsx` збирає всі композиції разом, тож один відсутній файл сцени валить
 * увесь бандл — і Studio віддає порожню сторінку без жодного пояснення, навіть
 * для інших, цілих відео. Дешевше сказати це до запуску, ніж дати людині
 * дивитись у порожній iframe і йти по консоль браузера.
 */
async function missingScenes(app: VideoApp, slug: string): Promise<string[]> {
  const timeline = path.join(app.src, slug, "timeline.ts");
  if (!(await exists(timeline))) return [`src/${slug}/timeline.ts`];

  const source = await readText(timeline);
  const missing: string[] = [];

  for (const m of source.matchAll(/from\s+"\.\/([^"]+)"/g)) {
    const ref = m[1]!;
    const base = path.join(app.src, slug, ref);
    const found =
      (await exists(`${base}.tsx`)) ||
      (await exists(`${base}.ts`)) ||
      (await exists(base));
    if (!found) missing.push(`src/${slug}/${ref}`);
  }

  return missing;
}

export async function startStudio(app: VideoApp, slug?: string): Promise<string> {
  if (slug) {
    const missing = await missingScenes(app, slug);
    if (missing.length) {
      throw new Error(
        `Композиція зібрана не повністю — Remotion не збере бандл, поки бракує:\n` +
          missing.map((m) => `  • ${m}`).join("\n") +
          `\n\nПерезапустіть крок «Сцени Remotion» — він допише те, чого немає.`,
      );
    }
  }

  // Паралельні кліки в UI не мають народжувати два процеси на один порт.
  if (state.starting) return state.starting;
  if (await isUp()) {
    if (state.root === null || state.root === app.root) return studioUrl();
    // Studio піднято з іншої аппи — там цієї композиції немає.
    stopStudio();
    await waitDown();
  }

  state.starting = (async () => {
    const child = spawn(
      `npx remotion studio --port ${config.studio.port} --no-open`,
      {
        cwd: app.root,
        env: remotionEnv(app),
        shell: true,
        windowsHide: true,
        detached: false,
      },
    );
    child.stdout?.resume();
    child.stderr?.resume();
    child.on("exit", () => {
      if (state.process !== child) return;
      state.process = null;
      state.startedAt = null;
      state.root = null;
      state.rel = null;
    });
    state.process = child;
    state.root = app.root;
    state.rel = app.rel;

    // Збірка бандла займає секунд двадцять; віддавати посилання раніше означає
    // показати користувачеві порожній iframe і «здається, не працює».
    const deadline = Date.now() + 120_000;
    while (Date.now() < deadline) {
      if (await isUp()) {
        state.startedAt = Date.now();
        return studioUrl();
      }
      if (child.exitCode !== null) throw new Error("remotion studio впав на старті");
      await sleep(1000);
    }

    stopStudio();
    throw new Error("remotion studio не піднявся за дві хвилини");
  })();

  try {
    return await state.starting;
  } finally {
    state.starting = null;
  }
}

/** Порт звільняється не одразу після kill — чекаємо, доки старий Studio справді зійде. */
async function waitDown(): Promise<void> {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline && (await isUp(500))) await sleep(300);
}

export function stopStudio() {
  const child = state.process;
  state.process = null;
  state.startedAt = null;
  state.root = null;
  state.rel = null;
  if (!child?.pid) return;

  // Studio тримає під собою бандлер і браузерні воркери; звичайний kill лишає їх.
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/f", "/t"], { windowsHide: true }).on(
      "error",
      () => child.kill("SIGKILL"),
    );
  } else {
    child.kill("SIGKILL");
  }
}
