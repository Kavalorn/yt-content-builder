import { rm, readdir, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ttsProject, musicProject, type VideoApp } from "../../../platform/config";
import { getState, trackUsedByOthers, type Job, type JobState } from "../infrastructure/persistence/jobs.repository";
import { assetsDir, videoDirName } from "../domain/naming";
import { AssistantBridge } from "../../assistant/public-api";
import { readText, writeFile } from "../../../platform/files";
import { appOfJob } from "./video-apps";

/**
 * Видалення відео разом із усім, що воно по собі лишило.
 *
 * Артефакти живуть у трьох чужих проєктах, і жоден із них не знає, що вони
 * чиїсь: `base_assets/yt-video-14/`, wav у `public/audio/`, тека сцен у `src/`,
 * проєкт озвучки в qwen3-tts. Прибирати це руками — вісім шляхів, які легко
 * переплутати між схожими номерами.
 *
 * Два місця тут не файли, а правки, і без них видалення ламає сусідів:
 *
 * `Root.tsx` збирає всі композиції разом, тож імпорт із теки, якої вже немає,
 * гасить **усі** відео в аппі, не тільки це. Тому тека сцен видаляється
 * винятково після того, як реєстрацію знято й перевірено, що посилань не
 * лишилось; не вийшло зняти — тека лишається на місці.
 *
 * `CLAUDE.md` — конституція, з якої наступний крок «сцени» бере приклади.
 * Запис про видалене відео посилався б на теку, якої нема, тож він теж іде.
 */

export type PurgeTarget = {
  label: string;
  path: string;
  kind: "dir" | "file";
  bytes: number;
};

export type PurgeEdit = { label: string; path: string };

export type PurgePlan = {
  targets: PurgeTarget[];
  edits: PurgeEdit[];
  /** Те, що знайшлось, але видалятись не буде, — з причиною. */
  kept: string[];
  bytes: number;
};

export type PurgeResult = {
  removed: string[];
  edited: string[];
  failed: { path: string; error: string }[];
  notes: string[];
};

/**
 * Межі дозволеного.
 *
 * Видаляти можна лише всередині керованих проєктів і в теці стрічок Claude.
 * Сам корінь — ніколи: помилка на один сегмент шляху коштувала б усього
 * проєкту, а не одного відео.
 */
const roots = (app: VideoApp) =>
  [
    // Аппа саме цього відео: у чужу, навіть сусідню, прибирання не лізе.
    app.root,
    ttsProject.root,
    musicProject.root,
    path.join(os.homedir(), ".claude", "projects"),
  ].map((p) => path.resolve(p).toLowerCase());

function insideManaged(target: string, app: VideoApp): boolean {
  const resolved = path.resolve(target).toLowerCase();
  return roots(app).some((root) => resolved !== root && resolved.startsWith(root + path.sep));
}

async function measure(target: string): Promise<{ kind: "dir" | "file"; bytes: number } | null> {
  let info: Awaited<ReturnType<typeof stat>>;
  try {
    info = await stat(target);
  } catch {
    return null;
  }

  if (info.isFile()) return { kind: "file", bytes: info.size };
  if (!info.isDirectory()) return null;

  let bytes = 0;
  try {
    for (const entry of await readdir(target, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      try {
        bytes += (await stat(path.join(entry.parentPath, entry.name))).size;
      } catch {
        /* зник між обходом і виміром — не привід ламати підрахунок */
      }
    }
  } catch {
    /* нехай розмір буде нульовим, ніж план не збереться */
  }

  return { kind: "dir", bytes };
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Тека сцен іде останньою: до неї треба зняти реєстрацію в Root.tsx. */
const SCENES_LABEL = "сцени Remotion";

async function candidates(
  job: Job,
  state: JobState,
): Promise<{ list: { label: string; path: string }[]; kept: string[] }> {
  const list: { label: string; path: string }[] = [];
  const kept: string[] = [];
  const app = appOfJob(job);
  const slug = job.slug;
  const videoNo = state.videoNo;

  if (videoNo !== undefined) {
    const dir = videoDirName(videoNo);
    list.push({ label: "ассети та сценарій", path: assetsDir(app, videoNo) });
    list.push({
      label: "завантажені ассети",
      path: path.join(app.root, "public", "resources", dir),
    });
    list.push({ label: "проєкт озвучки", path: path.join(ttsProject.outputProjects, dir) });
  }

  if (slug) {
    list.push({
      label: "голос у public/",
      path: path.join(app.publicAudio, `${slug}-voice.wav`),
    });
    list.push({
      label: "підкладка у public/",
      path: path.join(app.publicAudio, `${slug}-bed.mp3`),
    });
    list.push({ label: "кадри", path: path.join(app.out, "stills", slug) });
    // Кадри відео під `public/` клав старий крок мініатюри — той, що малював її
    // Remotion'ом. Нового вони не цікавлять, але в задачах, які пройшли до
    // заміни, лежать досі, і прибрати їх має саме прибирання.
    list.push({
      label: "матеріали мініатюри (старі)",
      path: path.join(app.root, "public", "thumb", slug),
    });
    list.push({ label: "мініатюри", path: path.join(app.out, "thumbs", slug) });
    list.push({ label: "знімки до правок", path: path.join(app.out, "fixes", slug) });
    list.push({ label: "рендер", path: path.join(app.out, `${slug}.mp4`) });
    list.push({ label: SCENES_LABEL, path: path.join(app.src, slug) });
  }

  // Картинки з заміток названі за ідентифікатором задачі, а не за slug: замітку
  // лишають і тоді, коли крок сценарію ще не проходив і slug не з'явився.
  list.push({ label: "картинки заміток", path: path.join(app.out, "notes", job.id) });

  if (state.renderPath) list.push({ label: "рендер", path: state.renderPath });

  // Підкладка видаляється, лише якщо її згенерували під це відео і на неї не
  // посилається інша задача — каталог у Ace-Step спільний на всіх.
  if (state.musicWav) {
    if (job.music_mode !== "generate") {
      kept.push(`${state.musicWav} — трек узятий із каталогу, а не згенерований`);
    } else if (trackUsedByOthers(job.id, state.musicWav)) {
      kept.push(`${state.musicWav} — цей трек обрала інша задача`);
    } else {
      list.push({ label: "згенерована підкладка", path: state.musicWav });
    }
  }

  for (const [label, sid] of [
    ["стрічка «сценарій»", job.script_session_id],
    ["стрічка «сцени»", job.scenes_session_id],
  ] as const) {
    if (!sid) continue;
    const file = await AssistantBridge.sessions.locate(sid);
    if (file) list.push({ label, path: file });
  }

  return { list, kept };
}

export async function planPurge(job: Job): Promise<PurgePlan> {
  const state = getState(job.id);
  const app = appOfJob(job);
  const { list, kept } = await candidates(job, state);

  const targets: PurgeTarget[] = [];
  const seen = new Set<string>();

  for (const item of list) {
    const key = path.resolve(item.path).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    if (!insideManaged(item.path, app)) {
      kept.push(`${item.path} — поза межами керованих проєктів`);
      continue;
    }

    const info = await measure(item.path);
    if (!info) continue;
    targets.push({ label: item.label, path: item.path, kind: info.kind, bytes: info.bytes });
  }

  const edits: PurgeEdit[] = [];
  if (job.composition_id) {
    edits.push({ label: "зняти реєстрацію композиції", path: path.join(app.src, "Root.tsx") });
    edits.push({ label: "прибрати запис про відео", path: app.claudeMd });
  }

  return {
    targets,
    edits,
    kept,
    bytes: targets.reduce((sum, t) => sum + t.bytes, 0),
  };
}

/**
 * Знімає композицію з тексту `Root.tsx`.
 *
 * Повертає новий текст або `null`, якщо посилання на теку відео все одно
 * лишились: саме це, а не факт заміни, вирішує, чи можна видаляти теку сцен.
 * Функція чиста, щоб її можна було перевірити, не чіпаючи файл.
 */
export function stripComposition(
  text: string,
  slug: string,
  compositionId: string,
): string | null {
  const ref = new RegExp(`"\\./${escapeRe(slug)}/`);
  if (!ref.test(text)) return text;

  // Імпорти будь-якої форми, однорядкові й багаторядкові: до крапки з комою
  // інших крапок з комою немає, тож жадібності тут взятись нема звідки.
  const imports = new RegExp(`import[^;]*?from\\s*"\\./${escapeRe(slug)}/[^"]*";\\r?\\n?`, "g");
  const orphaned = (text.match(imports) ?? []).flatMap(bindingsOf);

  const stripped = text
    .replace(imports, "")
    // `<Composition … />` — усередині тега немає `>` до самого закриття.
    .replace(
      new RegExp(`[ \\t]*<Composition[^>]*?id="${escapeRe(compositionId)}"[^>]*?/>\\r?\\n?`, "g"),
      "",
    );

  if (ref.test(stripped)) return null;

  // Головна перевірка: імена, що приїжджали тільки цими імпортами, більше ніде
  // не згадуються. Інакше ми щойно зробили Root.tsx, який не збирається, — а він
  // тримає всі відео проєкту, не лише це.
  for (const name of orphaned) {
    if (new RegExp(`\\b${escapeRe(name)}\\b`).test(stripped)) return null;
  }

  return stripped;
}

/** Локальні імена, які вводить один імпорт: `{ A as B, C }` → `B`, `C`. */
function bindingsOf(statement: string): string[] {
  const braces = /\{([\s\S]*?)\}/.exec(statement);
  const source = braces?.[1] ?? statement.replace(/^import\s+|\s+from[\s\S]*$/g, "");

  return source
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => /\bas\s+(\w+)$/.exec(part)?.[1] ?? part)
    .filter((name) => /^\w+$/.test(name));
}

/** Прибирає розділ про відео з ВІДЕО в CLAUDE.md — шукає за id композиції. */
export function stripVideoSection(text: string, compositionId: string): string | null {
  const heads = [...text.matchAll(/^### .*$/gm)];

  for (let i = 0; i < heads.length; i++) {
    const start = heads[i]!.index!;
    const end = heads[i + 1]?.index ?? text.length;
    if (!text.slice(start, end).includes("`" + compositionId + "`")) continue;
    return text.slice(0, start) + text.slice(end);
  }

  return null;
}

/** Правка файлу чистою функцією. `false` — трансформація не змогла. */
async function edit(file: string, transform: (text: string) => string | null): Promise<boolean> {
  const original = await readText(file).catch(() => null);
  if (original === null) return false;

  const next = transform(original);
  if (next === null) return false;
  if (next !== original) await writeFile(file, next);
  return true;
}

export async function purgeJob(job: Job): Promise<PurgeResult> {
  const plan = await planPurge(job);
  const app = appOfJob(job);
  const result: PurgeResult = { removed: [], edited: [], failed: [], notes: [...plan.kept] };

  const slug = job.slug;
  const compositionId = job.composition_id;
  let scenesUnlocked = true;

  if (slug && compositionId) {
    scenesUnlocked = await edit(path.join(app.src, "Root.tsx"), (text) =>
      stripComposition(text, slug, compositionId),
    );

    if (scenesUnlocked) {
      result.edited.push(`Root.tsx — композицію ${compositionId} знято з реєстрації`);
    } else {
      result.notes.push(
        `Root.tsx усе ще посилається на src/${slug}/ — теку сцен лишено, зніміть реєстрацію вручну`,
      );
    }

    if (await edit(app.claudeMd, (text) => stripVideoSection(text, compositionId))) {
      result.edited.push("CLAUDE.md — запис про відео прибрано");
    } else {
      result.notes.push("у CLAUDE.md запис про це відео не знайшовся");
    }
  }

  for (const target of plan.targets) {
    if (target.label === SCENES_LABEL && !scenesUnlocked) continue;
    try {
      await rm(target.path, { recursive: true, force: true });
      result.removed.push(target.path);
    } catch (err) {
      result.failed.push({ path: target.path, error: (err as Error).message });
    }
  }

  return result;
}
