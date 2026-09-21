import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { config, videoApp } from "../../../../platform/config";
import { singleton } from "../../../../platform/singleton";
import { remotionEnv } from "./temp";
import { bfile } from "../../../../platform/bunfile";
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
 * Екземпляр один на весь my-video, а не на задачу: усі композиції живуть в
 * одному проєкті, і другий процес лише з'їв би ядра, які потрібні рендеру.
 */

type StudioState = {
  process: ChildProcess | null;
  startedAt: number | null;
  starting: Promise<string> | null;
};

// Дочірній процес переживає перезавантаження модуля, тож і ручка до нього
// має пережити: інакше зупинити студію було б нічим.
const state = singleton<StudioState>("studio.state", () => ({
  process: null,
  startedAt: null,
  starting: null,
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
}> {
  return { running: await isUp(), url: studioUrl(), startedAt: state.startedAt };
}

/**
 * Які сцени згадані в `timeline.ts`, але не існують на диску.
 *
 * `Root.tsx` збирає всі композиції разом, тож один відсутній файл сцени валить
 * увесь бандл — і Studio віддає порожню сторінку без жодного пояснення, навіть
 * для інших, цілих відео. Дешевше сказати це до запуску, ніж дати людині
 * дивитись у порожній iframe і йти по консоль браузера.
 */
async function missingScenes(slug: string): Promise<string[]> {
  const timeline = path.join(videoApp.src, slug, "timeline.ts");
  const file = bfile(timeline);
  if (!(await file.exists())) return [`src/${slug}/timeline.ts`];

  const source = await file.text();
  const missing: string[] = [];

  for (const m of source.matchAll(/from\s+"\.\/([^"]+)"/g)) {
    const ref = m[1]!;
    const base = path.join(videoApp.src, slug, ref);
    const found =
      (await bfile(`${base}.tsx`).exists()) ||
      (await bfile(`${base}.ts`).exists()) ||
      (await bfile(base).exists());
    if (!found) missing.push(`src/${slug}/${ref}`);
  }

  return missing;
}

export async function startStudio(slug?: string): Promise<string> {
  if (slug) {
    const missing = await missingScenes(slug);
    if (missing.length) {
      throw new Error(
        `Композиція зібрана не повністю — Remotion не збере бандл, поки бракує:\n` +
          missing.map((m) => `  • ${m}`).join("\n") +
          `\n\nПерезапустіть крок «Сцени Remotion» — він допише те, чого немає.`,
      );
    }
  }

  if (await isUp()) return studioUrl();
  // Паралельні кліки в UI не мають народжувати два процеси на один порт.
  if (state.starting) return state.starting;

  state.starting = (async () => {
    const child = spawn(
      `npx remotion studio --port ${config.studio.port} --no-open`,
      {
        cwd: videoApp.root,
        env: remotionEnv(),
        shell: true,
        windowsHide: true,
        detached: false,
      },
    );
    child.stdout?.resume();
    child.stderr?.resume();
    child.on("exit", () => {
      state.process = null;
      state.startedAt = null;
    });
    state.process = child;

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

export function stopStudio() {
  const child = state.process;
  state.process = null;
  state.startedAt = null;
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
