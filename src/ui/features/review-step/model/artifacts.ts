import type { Reference, Step, Track, VideoCard } from "@/shared/api";

/**
 * Артефакти кроків.
 *
 * Сервер зберігає їх одним JSON-полем, тож типів у нього немає — форма кожного
 * артефакту задана тим, що крок кладе в `setArtifacts`. Описи зібрані тут, а не
 * розсипані по компонентах, щоб зміну в кроці було видно в одному місці.
 */

export type ScriptArtifacts = {
  scriptPath?: string;
  /** Текст дала людина — моделі на цьому кроці не було. */
  manual?: boolean;
  refs?: Reference[];
  /** Ті з джерел, які модель справді відкрила. */
  refsRead?: string[];
  chars?: number;
  blocks?: number;
  chunks?: number;
  estimatedSec?: number;
  targetSec?: number;
};

export type VoiceArtifacts = {
  mp3?: string | null;
  wav?: string;
  durationSec?: number;
  sentences?: number;
  words?: number;
  problems?: number[];
};

export type MusicArtifacts = {
  mode?: string;
  neededSec?: number;
  chosen?: string;
  track?: Track;
  tracks?: Track[];
  /** Що було відібрано наперед — заповнюється, коли крок усе одно спинився. */
  pool?: string[];
  /** Трек узято з наперед відібраних, а не обрано вручну. */
  fromPool?: boolean;
  caption?: string;
  durationSec?: number;
};

export type AssetsArtifacts = {
  voiceStatic?: string;
  bedStatic?: string;
};

export type ScenesArtifacts = {
  stills?: string[];
  acts?: { act: number; start: number; end: number }[];
  compositionId?: string;
  /** Правки, які вже внесли руками, — найдавніша перша. */
  fixes?: { at: number; text: string; shot?: string }[];
};

export type RenderArtifacts = {
  path?: string;
  bytes?: number;
  frames?: number | null;
  elapsedSec?: number;
  fps?: number | null;
};

export type ThumbArtifacts = {
  title?: string;
  subtitle?: string | null;
  badge?: string | null;
  candidates?: string[];
  pick?: number;
  path?: string | null;
  jpg?: string | null;
  /** Файл композиції, яку написав Клод. */
  component?: string;
  /** Мініатюру вставили руками — намальованих кандидатів може й не бути. */
  custom?: boolean;
  /** Крок працював у ручному режимі: ні Клода, ні Remotion у ньому не було. */
  manual?: boolean;
  source?: string;
  composition?: string;
  suggestions?: string[];
  dir?: string;
};

/**
 * Публікація. Тут два стани в одному типі: до вивантаження — те, що поїде
 * (`card`, `video`, `thumb`), після — те, що вже на каналі (`videoId`, `url`).
 * Розрізняє їх наявність `videoId`, і саме за ним панель вирішує, що малювати.
 */
export type PublishArtifacts = {
  video?: { path: string; bytes: number; durationSec: number | null };
  thumb?: { path: string | null; jpg: string | null; ready: boolean };
  card?: VideoCard;
  channel?: { id: string; title: string; url: string } | null;
  connected?: boolean;
  configured?: boolean;
  authProblem?: string | null;
  /** Назви, які запропонувала модель. */
  titleIdeas?: string[];
  /** Чому картку не можна вивантажити просто зараз. */
  problems?: string[];
  videoId?: string;
  url?: string;
  studioUrl?: string;
  publishedAt?: number;
  privacyStatus?: string;
  scheduledAt?: string | null;
  uploadStatus?: string | null;
  thumbOk?: boolean;
};

export const artifactsOf = <T>(step: Step): T => step.artifacts as T;
