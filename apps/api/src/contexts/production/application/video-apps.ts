import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { AppInstall, VideoAppInfo } from "@ycb/contracts";
import {
  APPS_DIR,
  appRel,
  config,
  defaultVideoApp,
  REPO_ROOT,
  videoAppAt,
  type VideoApp,
} from "../../../platform/config";
import { run } from "../../../platform/process";
import { singleton } from "../../../platform/singleton";
import { logger } from "../../../platform/logging";
import { appFolder, PLUMBING, readManifest, type AppKit } from "../domain/video-app";
import type { Job } from "../infrastructure/persistence/jobs.repository";

/**
 * Відео-аппи: у якій робиться відео, які аппи взагалі є і як завести нову.
 *
 * Аппа — окремий Remotion-проєкт зі своїм стилем, компонентами й конституцією
 * (`CLAUDE.md`). Канал обирає свою, і нове відео робиться в ній; уже заведене
 * пам'ятає, де лежать його файли, і не переїжджає слідом за каналом.
 *
 * Нову аппу заводять порожньою: каркас Remotion і заготовка конституції, без
 * жодного компонента чужого каналу. Стиль складає перше відео — так домовились,
 * щоб новий канал не виглядав як копія першого.
 */

/** Аппа, у якій лежать файли задачі. */
export function appOfJob(job: Pick<Job, "video_app">): VideoApp {
  return videoAppAt(job.video_app ?? config.video.app);
}

/** Звідки береться каркас нової аппи. Поруч із кодом сервера, у git. */
const TEMPLATE = path.join(REPO_ROOT, "apps", "api", "templates", "video-app");

const inside = (parent: string, child: string): boolean => {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
};

/**
 * Чи можна зробити цю теку аппою каналу. `null` — можна.
 *
 * Лише серед сусідів у `apps/` або аппа з конфігу: у теку аппи конвеєр пише
 * сцени, озвучку й рендер, а сторінка править її конституцію, — і вказати тут
 * довільний шлях означало б дозволити писати куди завгодно на диску.
 */
export function appProblem(target: string): string | null {
  const app = videoAppAt(target);
  // Сусідня тека `video-*`, а не будь-яка: `apps/api` теж лежить поруч, і
  // писати в неї сцени — останнє, чого тут хочеться.
  const allowed =
    app.root === defaultVideoApp.root ||
    (inside(APPS_DIR, app.root) &&
      path.dirname(app.root) === APPS_DIR &&
      path.basename(app.root).startsWith("video-"));
  if (!allowed) return `аппа має бути текою video-* у ${APPS_DIR}`;
  if (!existsSync(app.root)) return `теки ${app.rel} немає`;
  if (!existsSync(path.join(app.root, "package.json")) || !existsSync(path.join(app.src, "Root.tsx"))) {
    return `${app.rel} не схожа на Remotion-проєкт: немає package.json або src/Root.tsx`;
  }
  return null;
}

/**
 * Усі аппи, про які відомо: сусіди `video-*` у теці аппів і аппа з конфігу.
 *
 * Шукаються щоразу заново: теку могли завести руками, і вона має з'явитись у
 * списку без перезапуску сервера.
 */
export function knownApps(): VideoApp[] {
  const found = new Map<string, VideoApp>();
  found.set(defaultVideoApp.root, defaultVideoApp);

  let names: string[] = [];
  try {
    names = readdirSync(APPS_DIR);
  } catch {
    /* теки немає — лишається аппа з конфігу */
  }
  for (const name of names) {
    if (!name.startsWith("video-")) continue;
    const root = path.join(APPS_DIR, name);
    try {
      if (!statSync(root).isDirectory()) continue;
    } catch {
      continue;
    }
    if (!found.has(root)) found.set(root, videoAppAt(root));
  }

  return [...found.values()].sort((a, b) => a.rel.localeCompare(b.rel));
}

/** Скільки в аппі композицій: теки в `src/` зі своїм `Main.tsx`. */
function compositions(app: VideoApp): { slug: string; at: number }[] {
  let names: string[] = [];
  try {
    names = readdirSync(app.src);
  } catch {
    return [];
  }
  const out: { slug: string; at: number }[] = [];
  for (const slug of names) {
    const main = path.join(app.src, slug, "Main.tsx");
    const timeline = path.join(app.src, slug, "timeline.ts");
    try {
      if (!existsSync(timeline)) continue;
      out.push({ slug, at: statSync(main).mtimeMs });
    } catch {
      /* немає Main.tsx — не композиція */
    }
  }
  return out;
}

/**
 * Залежності стоять.
 *
 * `.package-lock.json` у `node_modules` npm пише наприкінці вдалої установки:
 * обірвана посередині — а її обриває й перезапуск сервера — його не лишає, і
 * напівпорожня тека не видаватиметься готовою.
 */
const installed = (app: VideoApp): boolean =>
  existsSync(path.join(app.root, "node_modules", "@remotion", "cli", "package.json")) &&
  existsSync(path.join(app.root, "node_modules", ".package-lock.json"));

// ── установка залежностей ───────────────────────────────────────────────────

type Installs = Map<string, AppInstall>;

const installs = singleton<Installs>("video-apps.installs.v1", () => new Map());

const idle = (): AppInstall => ({
  running: false,
  startedAt: null,
  finishedAt: null,
  error: null,
  log: [],
});

export const installState = (app: VideoApp): AppInstall => installs.get(app.root) ?? idle();

/** Скільки рядків виводу npm тримати: досить, щоб бачити рух і причину відмови. */
const LOG_LINES = 30;

/**
 * Поставити залежності — у фоні.
 *
 * `npm`, а не `bun`: так заведена перша аппа, і так її ставив Remotion сам.
 * Хвилини роботи й сотні мегабайтів, тож відповідь не чекає кінця: стан
 * видно в списку аппів, а стрічка виводу — щоб не гадати, чи воно рухається.
 *
 * `YCB_NO_INSTALL=1` — для тестів: установка там не потрібна й була б
 * хвилинами мережі на кожен прогін.
 */
export function installApp(app: VideoApp): AppInstall {
  const current = installs.get(app.root);
  if (current?.running) return current;

  const state: AppInstall = { ...idle(), running: true, startedAt: Date.now() };
  installs.set(app.root, state);

  const keep = (line: string) => {
    const text = line.trim();
    if (!text) return;
    state.log.push(text);
    if (state.log.length > LOG_LINES) state.log.splice(0, state.log.length - LOG_LINES);
  };

  if (process.env.YCB_NO_INSTALL === "1") {
    keep("установку вимкнено (YCB_NO_INSTALL=1)");
    Object.assign(state, { running: false, finishedAt: Date.now() });
    return state;
  }

  void run("npm", ["install", "--no-audit", "--no-fund"], {
    cwd: app.root,
    shell: true,
    timeoutMs: 30 * 60_000,
    onStdout: keep,
    onStderr: keep,
  })
    .then((res) => {
      if (res.code !== 0) state.error = `npm install завершився з кодом ${res.code}`;
    })
    .catch((error: unknown) => {
      state.error = error instanceof Error ? error.message : String(error);
    })
    .finally(() => {
      state.running = false;
      state.finishedAt = Date.now();
      logger.log(
        state.error ? `${app.rel}: ${state.error}` : `${app.rel}: залежності встановлено`,
        "VideoApps",
      );
    });

  return state;
}

// ── заведення нової ─────────────────────────────────────────────────────────

/** Файли каркаса, у яких є що підставити. Решта копіюється як є. */
const TEXT = /\.(md|json|ts|tsx|mjs|css)$|^\.gitignore$|^\.prettierrc$/;

/**
 * Завести порожню аппу.
 *
 * Каркас — з `apps/api/templates/video-app`: Remotion, Tailwind, лінт і
 * заготовка конституції під цей канал. Компонентів, палітри й шрифтів чужого
 * каналу тут немає навмисно.
 *
 * `skills` — скіли Remotion (`remotion-dev/skills`) з аппи конфігу. Це не
 * стиль, а довідка про сам Remotion, і модель без неї пише гірший код; але
 * вони не обов'язкові, тож копіюються лише з галочкою.
 */
export function createApp(input: {
  name: string;
  title: string;
  niche: string;
  skills: boolean;
}): VideoApp {
  const named = appFolder(input.name);
  if (!named.ok) throw new Error(named.error);

  const root = path.join(APPS_DIR, named.folder);
  if (existsSync(root)) throw new Error(`${appRel(root)} уже є — оберіть її або інше ім'я`);
  if (!existsSync(TEMPLATE)) throw new Error(`немає каркаса аппи: ${TEMPLATE}`);

  const skillsFrom = path.join(defaultVideoApp.root, ".claude", "skills");
  const withSkills = input.skills && existsSync(skillsFrom);

  const niche = input.niche.trim();
  const values: Record<string, string> = {
    APP_NAME: named.folder,
    CHANNEL_TITLE: input.title.trim() || named.folder,
    NICHE: niche
      ? /[.!?…]$/.test(niche)
        ? niche
        : `${niche}.`
      : "ще не описана — опиши її тут одним-двома реченнями, щойно вона стане ясна з перших відео.",
    SKILLS_RULE: withSkills
      ? "Використовуй скіл remotion-best-practices."
      : "Скілів Remotion у цій аппі немає — спирайся на документацію Remotion.",
  };

  const copy = (from: string, to: string) => {
    mkdirSync(to, { recursive: true });
    for (const entry of readdirSync(from, { withFileTypes: true })) {
      const source = path.join(from, entry.name);
      const target = path.join(to, entry.name);
      if (entry.isDirectory()) {
        copy(source, target);
      } else if (TEXT.test(entry.name)) {
        const text = readFileSync(source, "utf8").replace(
          /\{\{([A-Z_]+)\}\}/g,
          (whole, key: string) => values[key] ?? whole,
        );
        writeFileSync(target, text);
      } else {
        cpSync(source, target);
      }
    }
  };

  copy(TEMPLATE, root);

  // Порожні теки, які конвеєр наповнює сам: у git їх немає, а без них перший
  // крок шукав би, куди покласти сценарій.
  for (const dir of ["base_assets", "out", path.join("public", "brand"), path.join("src", "shared")]) {
    mkdirSync(path.join(root, dir), { recursive: true });
  }

  if (withSkills) {
    cpSync(skillsFrom, path.join(root, ".claude", "skills"), { recursive: true });
    const agents = path.join(defaultVideoApp.root, ".agents", "skills");
    if (existsSync(agents)) cpSync(agents, path.join(root, ".agents", "skills"), { recursive: true });
    const lock = path.join(defaultVideoApp.root, "skills-lock.json");
    if (existsSync(lock)) cpSync(lock, path.join(root, "skills-lock.json"));
  }

  return videoAppAt(root);
}

// ── конституція ─────────────────────────────────────────────────────────────

/** Більше — це вже не конституція, а книжка, і платить за неї кожен хід моделі. */
const CONSTITUTION_MAX = 200_000;

export function readConstitution(app: VideoApp): string {
  try {
    return readFileSync(app.claudeMd, "utf8");
  } catch {
    return "";
  }
}

/**
 * Переписати конституцію аппи.
 *
 * Правиться вона руками — саме тут людина вписує новому каналу палітру й
 * нішу. Перевірка одна: аппа мусить бути справжньою, бо писати файл ми
 * будемо в її теку.
 */
export function writeConstitution(app: VideoApp, text: string): void {
  const problem = appProblem(app.root);
  if (problem) throw new Error(problem);
  if (text.length > CONSTITUTION_MAX) throw new Error("конституція задовга");
  writeFileSync(app.claudeMd, text);
}

// ── опис для панелі ─────────────────────────────────────────────────────────

/** Аппи списком — зі станом кожної й каналами, що в ній роблять відео. */
export function listApps(bindings: { id: string; title: string; app: string | null }[]): VideoAppInfo[] {
  const apps = knownApps();

  // Прив'язана аппа може лежати поза пошуком — тоді її однаково видно.
  for (const binding of bindings) {
    if (!binding.app) continue;
    const app = videoAppAt(binding.app);
    if (!apps.some((a) => a.root === app.root)) apps.push(app);
  }

  return apps.map((app) => {
    const exists = existsSync(app.root);
    const remotion =
      exists && existsSync(path.join(app.root, "package.json")) && existsSync(path.join(app.src, "Root.tsx"));
    const ready = remotion && installed(app);
    const install = installState(app);
    return {
      path: app.rel,
      name: path.basename(app.root),
      exists,
      remotion,
      installed: ready,
      install,
      videos: compositions(app).length,
      constitution: existsSync(app.claudeMd),
      isDefault: app.root === defaultVideoApp.root,
      channels: bindings
        .filter((b) => b.app && videoAppAt(b.app).root === app.root)
        .map(({ id, title }) => ({ id, title })),
      problem: !exists
        ? "теки немає"
        : !remotion
          ? "не схожа на Remotion-проєкт"
          : install.running
            ? null
            : !ready
              ? "залежності не встановлено"
              : null,
    };
  });
}

/** Теки всіх відомих апп — для перевірки, що файл можна віддати, і для нумерації відео. */
export const knownAppRoots = (): string[] => knownApps().map((a) => a.root);

// ── що бачить промпт сцен ───────────────────────────────────────────────────

/**
 * Що вже є в аппі — для промпту сцен.
 *
 * Форма композиції береться з готового відео тієї ж аппи: у кожної свої
 * компоненти, і приклад із чужої вчив би модель чужого стилю.
 */
export function appKit(app: VideoApp): AppKit {
  let manifest: { example: string | null } = { example: null };
  try {
    manifest = readManifest(JSON.parse(readFileSync(path.join(app.root, "ycb.json"), "utf8")));
  } catch {
    /* маніфесту немає — це нормально */
  }

  const made = compositions(app);
  const pinned = manifest.example && made.some((c) => c.slug === manifest.example) ? manifest.example : null;
  const latest = made.sort((a, b) => b.at - a.at)[0]?.slug ?? null;

  const shared = path.join(app.src, "shared");
  let files: string[] = [];
  try {
    files = readdirSync(shared);
  } catch {
    /* спільних компонентів ще немає */
  }

  const fileBound = files
    .filter((name) => /\.tsx?$/.test(name))
    .filter((name) => {
      try {
        return readFileSync(path.join(shared, name), "utf8").includes("resources/");
      } catch {
        return false;
      }
    })
    .map((name) => name.replace(/\.tsx?$/, ""))
    .sort();

  return {
    example: pinned ?? latest,
    plumbing: PLUMBING.every((name) => files.includes(name)),
    fileBound,
  };
}
