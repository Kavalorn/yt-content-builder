import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Конфіг читається один раз на старті. Він майже весь — це абсолютні шляхи до
 * трьох чужих проєктів, тому головна цінність цього модуля не в самому читанні,
 * а в `assertProjects()`: якщо шлях протух, краще впасти на старті сервера, ніж
 * через дві години озвучки.
 */

export type StepKey =
  | "script"
  | "voice"
  | "music"
  | "assets"
  | "scenes"
  | "render"
  | "thumb";

export const STEP_KEYS: StepKey[] = [
  "script",
  "voice",
  "music",
  "assets",
  "scenes",
  "render",
  // Мініатюра йде після рендеру: вона нічого не додає до відео, зате може взяти
  // з нього кадр, і не тримає багатогодинний конвеєр заради картинки.
  "thumb",
];

export const STEP_TITLES: Record<StepKey, string> = {
  script: "Сценарій",
  voice: "Озвучка",
  music: "Музична підкладка",
  assets: "Розкладка ассетів",
  scenes: "Сцени Remotion",
  render: "Рендер",
  thumb: "Мініатюра",
};

export type StepMode = "auto" | "confirm";

/**
 * Звернення до Claude: текст для озвучки, сцени Remotion і — на вимогу —
 * варіанти заголовка мініатюри. Решта кроків детермінована.
 */
export const PROFILE_KEYS = ["script", "scenes", "thumb"] as const;

export type ProfileKey = (typeof PROFILE_KEYS)[number];

export const PROFILE_TITLES: Record<ProfileKey, string> = {
  script: "Сценарій",
  scenes: "Сцени",
  thumb: "Заголовок мініатюри",
};

/** Рівні міркування, які приймає `claude --effort`. */
export const EFFORT_LEVELS = ["low", "medium", "high", "xhigh", "max"] as const;

export type Profile = { model: string; effort: string | null };

export type Config = {
  port: number;
  projects: { myVideo: string; tts: string; music: string };
  python: { tts: string; music: string };
  claude: {
    bin: string;
    permissionMode: string;
    models: Record<ProfileKey, string>;
    effort: Partial<Record<ProfileKey, string>>;
    /**
     * Кожен виклик іде своєю сесією з відомим наперед ідентифікатором. Ділити
     * стрічку тепер нема між ким — на відео лишилось два звернення, — але id
     * потрібен, щоб розмову можна було відкрити в переглядачі.
     */
    sessions: { enabled: boolean };
    timeoutMs: number;
  };
  tts: { voice: string; retries: number };
  music: {
    seedDurationSec: number;
    bedVolume: number;
    /** Опис треку для ACE-Step. Підкладка має не заважати голосу — цього досить. */
    caption: string;
    bpm: number;
  };
  render: { concurrency: number };
  /** Мініатюра: скільки варіантів макета малювати за один прогін. */
  thumb: { variants: number };
  studio: { port: number };
  defaultStepModes: Record<StepKey, StepMode>;
};

export const ROOT = path.resolve(import.meta.dir, "..");

export const config: Config = await Bun.file(path.join(ROOT, "config.json")).json();

// Windows не віддає порт, поки живі SSE-з'єднання відкритих вкладок, тож після
// вбитого сервера підняти новий на тому ж місці інколи не виходить. `PORT`
// рятує цю ситуацію, не змушуючи правити конфіг.
if (process.env.PORT) config.port = Number(process.env.PORT) || config.port;

/** Профіль виклику з конфігу — основа, яку задача може перекрити. */
export function defaultProfile(key: ProfileKey): Profile {
  return {
    model: config.claude.models[key] ?? "sonnet",
    effort: config.claude.effort?.[key] ?? null,
  };
}

/** Чи заводити сесію з нашим ідентифікатором — заради переглядача розмов. */
export const sessionsOn = (): boolean => config.claude.sessions?.enabled === true;

// Копії артефактів у себе не тримаємо: рендер важить 65 МБ, озвучка 9, підкладка
// 4 — усе це вже лежить у трьох керованих проєктах, і другий примірник означав би
// лише зайві гігабайти й дві правди про те, який файл справжній. У базі
// зберігаються шляхи, а UI віддає файли через /api/file.
export const DB_PATH = path.join(ROOT, "yt-content-builder.sqlite");

/** Шляхи всередині my-video, які потрібні майже кожному кроку. */
export const myVideo = {
  root: config.projects.myVideo,
  baseAssets: path.join(config.projects.myVideo, "base_assets"),
  publicAudio: path.join(config.projects.myVideo, "public", "audio"),
  src: path.join(config.projects.myVideo, "src"),
  out: path.join(config.projects.myVideo, "out"),
  claudeMd: path.join(config.projects.myVideo, "CLAUDE.md"),
};

export const ttsProject = {
  root: config.projects.tts,
  runner: path.join(config.projects.tts, "tts_run.py"),
  outputProjects: path.join(config.projects.tts, "output", "projects"),
  voices: path.join(config.projects.tts, "output", "voices"),
  records: path.join(config.projects.tts, "records"),
};

export const musicProject = {
  root: config.projects.music,
  runner: path.join(config.projects.music, "music_run.py"),
  outputs: path.join(config.projects.music, "outputs"),
  checkpoints: path.join(config.projects.music, "checkpoints"),
  repo: path.join(config.projects.music, "ACE-Step-1.5"),
};

/** Перевірка на старті: усе, без чого пайплайн не поїде взагалі. */
export function assertProjects(): string[] {
  const problems: string[] = [];

  const required: [string, string][] = [
    ["my-video", myVideo.root],
    ["my-video/CLAUDE.md", myVideo.claudeMd],
    ["qwen3-tts", ttsProject.root],
    ["qwen3-tts/qwen3tts", path.join(ttsProject.root, "qwen3tts")],
    ["Ace-Step1.5", musicProject.root],
    ["Ace-Step1.5/checkpoints", musicProject.checkpoints],
    ["python (tts)", config.python.tts],
    ["python (music)", config.python.music],
  ];

  for (const [label, target] of required) {
    if (!existsSync(target)) problems.push(`${label}: не знайдено ${target}`);
  }

  return problems;
}
