/**
 * Контракт сервера — рівно те, що приходить по HTTP, без жодних домішок.
 *
 * Тут немає похідних і зручних полів: усе, що обчислюється з цих даних, живе
 * в моделях сутностей. Так видно, що змінилось на сервері, коли перестало
 * збиратись.
 */

export type StepKey =
  | "script"
  | "voice"
  | "music"
  | "assets"
  | "scenes"
  | "render"
  | "thumb";
export type StepMode = "auto" | "confirm";
export type MusicMode = "pick" | "random" | "generate";

export type JobStatus =
  | "pending"
  | "running"
  | "waiting"
  | "done"
  | "failed"
  | "cancelled";

export type StepStatus =
  | "pending"
  | "running"
  | "waiting"
  | "awaiting_input"
  | "done"
  | "failed"
  | "skipped";

export type JobState = {
  videoNo?: number;
  scriptPath?: string;
  voiceSec?: number;
  voiceWav?: string;
  musicWav?: string;
  musicMp3?: string;
  renderPath?: string;
  stills?: string[];
  acts?: { id: number; start: number; end: number; text: string }[];
  thumbTitle?: string;
  thumbPath?: string;
  thumbCandidates?: string[];
  thumbPick?: number;
  thumbSuggestions?: string[];
};

export type Job = {
  id: string;
  title: string;
  description: string;
  target_sec: number;
  slug: string | null;
  composition_id: string | null;
  voice: string;
  music_mode: MusicMode;
  music_track: string | null;
  /** JSON-масив шляхів, відібраних наперед у формі створення. */
  music_pool_json: string;
  music_duration_sec: number | null;
  status: JobStatus;
  cost_usd: number;
  error: string | null;
  created_at: number;
  state: JobState;
  script_session_id: string | null;
  scenes_session_id: string | null;
};

export type JobSummary = {
  id: string;
  title: string;
  status: JobStatus;
  target_sec: number;
  cost_usd: number;
  steps: { key: StepKey; status: StepStatus; mode: StepMode }[];
};

export type Step = {
  key: StepKey;
  mode: StepMode;
  status: StepStatus;
  interacted: number;
  started_at: number | null;
  finished_at: number | null;
  cost_usd: number;
  error: string | null;
  artifacts: Record<string, unknown>;
};

export type JobDetail = { job: Job; steps: Step[] };

export type Health = {
  ok: boolean;
  problems: string[];
  running: string | null;
  queued: string[];
};

export type Track = {
  name: string;
  path: string;
  durationSec: number | null;
  caption: string | null;
  bpm: number | null;
  fits?: boolean;
  /** Скільки задач посилаються на трек і скільки з них зараз у роботі. */
  usedBy?: number;
  activeUse?: number;
};

/** Пісочниця мініатюр: той самий ланцюг, що в кроці, тільки без задачі. */
export type ThumbBench = {
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  progress: { done: number; total: number; etaSec?: number; message?: string } | null;
  log: { ts: number; level: string; message: string }[];
  error: string | null;
  title: string | null;
  subtitle: string | null;
  badge: string | null;
  notes: string | null;
  candidates: string[];
  /** Чи є вже написана композиція — від цього залежить, що можна натиснути. */
  drawn: boolean;
};

/** Генерація підкладки поза задачею — стан єдиного прогону на сервері. */
export type MusicBench = {
  running: boolean;
  name: string | null;
  prompt: string | null;
  targetSec: number | null;
  startedAt: number | null;
  finishedAt: number | null;
  progress: { done: number; total: number; etaSec?: number; message?: string } | null;
  log: { ts: number; level: string; message: string }[];
  error: string | null;
  result: { path: string; name: string; durationSec: number } | null;
};

export type LogEvent = {
  id: number;
  step_key: string | null;
  ts: number;
  level: string;
  message: string;
};

export type ClaudeCall = {
  id: number;
  step_key: StepKey;
  label: string;
  session_id: string | null;
  model: string | null;
  ts: number;
  duration_ms: number;
  cost_usd: number;
  num_turns: number;
  in_tokens: number;
  out_tokens: number;
  cache_write: number;
  cache_read: number;
};

export type LivePhase = "starting" | "thinking" | "writing" | "tool" | "done";

export type LiveCall = {
  jobId: string;
  stepKey: StepKey;
  label: string;
  model: string | null;
  effort: string | null;
  sessionId: string | null;
  startedAt: number;
  phase: LivePhase;
  tool: string | null;
  turns: number;
  usage: {
    input: number;
    output: number;
    cacheWrite: number;
    cacheRead: number;
    thinking: number;
  };
};

export type Profile = { model: string; effort: string | null; overridden: boolean };

export type ProfilesPayload = {
  profiles: Record<string, Profile>;
  titles: Record<string, string>;
  efforts: string[];
};

export type SessionTool = { name: string; brief: string };

export type SessionEntry = {
  i: number;
  role: "user" | "assistant" | "system";
  ts: number | null;
  text: string;
  tools: SessionTool[];
  usage: { input: number; output: number; cacheWrite: number; cacheRead: number } | null;
  model: string | null;
};

export type SessionPage = {
  sessionId: string;
  file: string;
  bytes: number;
  total: number;
  from: number;
  entries: SessionEntry[];
};

export type StudioStatus = { running: boolean; url: string; startedAt: number | null };

export type PurgeTarget = {
  label: string;
  path: string;
  kind: "dir" | "file";
  bytes: number;
};

export type PurgePlan = {
  targets: PurgeTarget[];
  edits: { label: string; path: string }[];
  /** Знайдене, але недоторкане — з причиною. */
  kept: string[];
  bytes: number;
  running: boolean;
};

export type PurgeResult = {
  removed: string[];
  edited: string[];
  failed: { path: string; error: string }[];
  notes: string[];
};
