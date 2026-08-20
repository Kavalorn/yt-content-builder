export type StepKey = "script" | "voice" | "music" | "assets" | "scenes" | "render";
export type StepMode = "auto" | "confirm";
export type MusicMode = "pick" | "random" | "generate";

export type StepSummary = { key: StepKey; status: string; mode: StepMode };

export type JobSummary = {
  id: string;
  title: string;
  status: string;
  target_sec: number;
  cost_usd: number;
  steps: StepSummary[];
};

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
  music_duration_sec: number | null;
  status: string;
  cost_usd: number;
  error: string | null;
  created_at: number;
  state: JobState;
  script_session_id: string | null;
  scenes_session_id: string | null;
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

export type Step = {
  key: StepKey;
  mode: StepMode;
  status: string;
  interacted: number;
  started_at: number | null;
  finished_at: number | null;
  cost_usd: number;
  error: string | null;
  artifacts: Record<string, unknown>;
};

export type JobDetail = { job: Job; steps: Step[] };

export type Track = {
  name: string;
  path: string;
  durationSec: number | null;
  caption: string | null;
  bpm: number | null;
  fits?: boolean;
};

export type LogEvent = {
  id: number;
  step_key: string | null;
  ts: number;
  level: string;
  message: string;
};

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "content-type": "application/json" } : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error ?? res.statusText);
  return data as T;
}

export const api = {
  health: () =>
    req<{ ok: boolean; problems: string[]; running: string | null; queued: string[] }>(
      "/api/health",
    ),
  voices: () => req<string[]>("/api/voices"),
  tracks: (neededSec = 0) => req<Track[]>(`/api/tracks?needed=${Math.round(neededSec)}`),
  jobs: () => req<JobSummary[]>("/api/jobs"),
  job: (id: string) => req<JobDetail>(`/api/jobs/${id}`),

  create: (body: unknown) =>
    req<JobDetail>("/api/jobs", { method: "POST", body: JSON.stringify(body) }),

  approve: (id: string, body: unknown) =>
    req<JobDetail>(`/api/jobs/${id}/approve`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  retry: (id: string, step: StepKey) =>
    req<JobDetail>(`/api/jobs/${id}/retry`, {
      method: "POST",
      body: JSON.stringify({ step }),
    }),

  cancel: (id: string) => req<JobDetail>(`/api/jobs/${id}/cancel`, { method: "POST" }),

  remove: (id: string) => req<{ ok: true }>(`/api/jobs/${id}`, { method: "DELETE" }),

  setMode: (id: string, step: StepKey, mode: StepMode) =>
    req<JobDetail>(`/api/jobs/${id}/steps/${step}`, {
      method: "PATCH",
      body: JSON.stringify({ mode }),
    }),

  calls: (id: string) => req<ClaudeCall[]>(`/api/jobs/${id}/calls`),

  live: (id: string) => req<LiveCall | null>(`/api/jobs/${id}/live`),

  profiles: (id: string) => req<ProfilesPayload>(`/api/jobs/${id}/profiles`),

  /** Дефолти з конфігу — для форми створення, коли задачі ще нема. */
  defaultProfiles: () => req<ProfilesPayload>("/api/profiles"),

  setProfile: (
    id: string,
    body: {
      key?: string;
      /** Одне значення на всі види викликів — так вибір робиться один раз. */
      all?: boolean;
      model?: string;
      effort?: string | null;
      reset?: boolean;
    },
  ) =>
    req<{ profiles: Record<string, Profile> }>(`/api/jobs/${id}/profiles`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  session: (sid: string, opts: { before?: number; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (opts.before !== undefined) q.set("before", String(opts.before));
    if (opts.limit !== undefined) q.set("limit", String(opts.limit));
    const tail = q.toString();
    return req<SessionPage>(`/api/sessions/${sid}${tail ? `?${tail}` : ""}`);
  },

  sessionRawUrl: (sid: string) => `/api/sessions/${sid}/raw`,

  studioStatus: () =>
    req<{ running: boolean; url: string; startedAt: number | null }>("/api/studio"),
  studioStart: (slug?: string) =>
    req<{ running: boolean; url: string }>("/api/studio", {
      method: "POST",
      body: JSON.stringify({ slug }),
    }),
  studioStop: () => req<{ running: boolean; url: string }>("/api/studio", { method: "DELETE" }),

  fileUrl: (path: string) => `/api/file?path=${encodeURIComponent(path)}`,
  fileText: async (path: string) => {
    const res = await fetch(api.fileUrl(path));
    if (!res.ok) throw new Error("не читається");
    return res.text();
  },
};

export const STEP_TITLES: Record<StepKey, string> = {
  script: "Сценарій",
  voice: "Озвучка",
  music: "Музична підкладка",
  assets: "Розкладка ассетів",
  scenes: "Сцени Remotion",
  render: "Рендер",
};

export const STEP_ORDER: StepKey[] = [
  "script",
  "voice",
  "music",
  "assets",
  "scenes",
  "render",
];
