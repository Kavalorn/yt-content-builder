import path from "node:path";
import { config, REPO_ROOT } from "../../../../platform/config";
import { settingsService } from "../../../settings/public-api";
import { charge, markExhausted, type QuotaOp } from "../../application/quota";
import { bfile } from "../../../../platform/bunfile";

/**
 * Канал YouTube: авторизація й вивантаження.
 *
 * Тут немає жодної залежності — офіційний googleapis тягне за собою пів
 * екосистеми заради трьох POST-запитів, а нам потрібні саме три: обмін коду на
 * токени, оновлення токена й resumable upload. Решта модуля — це те, чого в
 * бібліотеці все одно не було б: докачка частинами з прогресом, бо відео важить
 * шістдесят мегабайтів і обірвана на сорок восьмому мегабайті сесія має
 * продовжитись, а не початись наново.
 *
 * Секрети сюди не потрапляють з конфігу навмисно. `config.json` лежить у git, а
 * client_secret — ні: він читається з файла поза репозиторієм або зі змінних
 * оточення. Токени живуть у таблиці налаштувань, разом з ними — id каналу, щоб
 * панель могла показати, КУДИ саме поїде відео.
 */

/**
 * Найширший скоуп каналу — єдиний, з яким Google пускає до `videos.update`.
 *
 * Винесений окремо, бо потрібен не лише в списку згоди: старий токен оновлення
 * про нього не знає — у ньому записано те, на що згода була НА МОМЕНТ
 * підключення. Тому збережений список ще й звіряється.
 */
export const MANAGE_SCOPE = "https://www.googleapis.com/auth/youtube";

/**
 * Вивантаження, читання каналу й правка вже викладеного.
 *
 * Другий скоуп потрібен лише щоб назвати канал; третій — щоб перенести дату
 * виходу запланованому відео. Без нього Google відповідає 403
 * `insufficientPermissions`, і дізнавались би про це посеред переносу.
 */
export const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  MANAGE_SCOPE,
];

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const API = "https://www.googleapis.com/youtube/v3";
const UPLOAD = "https://www.googleapis.com/upload/youtube/v3";

const TOKENS_KEY = "youtube_tokens";
const STATE_KEY = "youtube_oauth_state";

/**
 * Частина докачки. Кратна 256 КіБ — цього вимагає протокол; вісім мегабайтів
 * дають десяток оновлень прогресу на типовому відео й не змушують перезаливати
 * півхвилини роботи через один обірваний запит.
 */
const CHUNK = 8 * 1024 * 1024;

/** Скільки разів пробувати ту саму частину, перш ніж визнати вивантаження невдалим. */
const CHUNK_ATTEMPTS = 5;

export type Credentials = { clientId: string; clientSecret: string; redirectUri: string };

export type Tokens = {
  refreshToken: string;
  accessToken: string | null;
  /** Мітка часу, після якої токен доступу вважається протухлим. */
  expiresAt: number;
  scope: string;
  channelId: string | null;
  channelTitle: string | null;
  connectedAt: number;
};

export type Channel = { id: string; title: string; url: string };

export type YouTubeStatus = {
  /** Є client_id і client_secret — інакше підключати нема чим. */
  configured: boolean;
  /** Є токен оновлення — тобто канал уже підключали. */
  connected: boolean;
  channel: Channel | null;
  redirectUri: string;
  credentialsFile: string;
  scopes: string[];
  connectedAt: number | null;
  /**
   * Чи дозволяє видана згода правити вже викладене.
   *
   * Окремо від `problem`, бо це не поломка підключення: вантажити відео такий
   * токен уміє, і казати «канал не налаштовано» через нього було б брехнею.
   * Не вміє він рівно одного — переносити дату виходу.
   */
  canManage: boolean;
  problem: string | null;
};

export class YouTubeError extends Error {
  constructor(
    message: string,
    readonly status = 0,
    readonly reason: string | null = null,
  ) {
    super(message);
    this.name = "YouTubeError";
  }
}

// ── облікові дані ───────────────────────────────────────────────────────────

/** Куди Google поверне людину після згоди. Має збігатись із записаним у консолі. */
export function redirectUri(): string {
  return config.youtube?.redirectUri || `http://localhost:${config.port}/api/youtube/callback`;
}

export function credentialsPath(): string {
  const raw = config.youtube?.credentialsFile || ".secrets/youtube-client.json";
  return path.isAbsolute(raw) ? raw : path.join(REPO_ROOT, raw);
}

/**
 * Облікові дані застосунку.
 *
 * Порядок джерел не випадковий: змінні оточення перекривають файл, бо їх
 * задають свідомо й на один запуск, а файл — це те, що завантажили з консолі
 * Google і забули. Формат файла — рівно той, що віддає консоль, з обгорткою
 * `installed` або `web`, щоб не доводилось нічого переписувати руками.
 */
export async function loadCredentials(): Promise<Credentials | null> {
  const idFromEnv = process.env.YOUTUBE_CLIENT_ID?.trim();
  const secretFromEnv = process.env.YOUTUBE_CLIENT_SECRET?.trim();
  if (idFromEnv && secretFromEnv) {
    return { clientId: idFromEnv, clientSecret: secretFromEnv, redirectUri: redirectUri() };
  }

  const file = bfile(credentialsPath());
  if (!(await file.exists())) return null;

  try {
    const raw = (await file.json()) as Record<string, unknown>;
    const block = (raw.installed ?? raw.web ?? raw) as {
      client_id?: string;
      client_secret?: string;
    };
    if (!block.client_id || !block.client_secret) return null;
    return {
      clientId: block.client_id,
      clientSecret: block.client_secret,
      redirectUri: redirectUri(),
    };
  } catch {
    return null;
  }
}

async function requireCredentials(): Promise<Credentials> {
  const creds = await loadCredentials();
  if (!creds) {
    throw new YouTubeError(
      `немає облікових даних застосунку: покладіть client_secret із Google Cloud у ${credentialsPath()}`,
    );
  }
  return creds;
}

// ── токени ──────────────────────────────────────────────────────────────────

export function readTokens(): Tokens | null {
  const raw = settingsService.get(TOKENS_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Tokens;
    return parsed.refreshToken ? parsed : null;
  } catch {
    return null;
  }
}

function writeTokens(tokens: Tokens) {
  settingsService.set(TOKENS_KEY, JSON.stringify(tokens));
}

/** Чи є в збереженій згоді право правити вже викладене відео. */
const mayManage = (tokens: Tokens | null): boolean =>
  Boolean(tokens?.scope?.split(" ").includes(MANAGE_SCOPE));

export function disconnect() {
  settingsService.set(TOKENS_KEY, "");
}

// ── авторизація ─────────────────────────────────────────────────────────────

/**
 * Посилання, яким людина дає згоду.
 *
 * `access_type=offline` разом із `prompt=consent` — єдиний спосіб надійно
 * отримати токен оновлення: на повторній згоді Google його не віддає, і
 * підключення мовчки перетворилось би на годинне, а потім зламалось.
 *
 * Одноразовий `state` лежить у базі, а не в пам'яті процесу: `bun --hot`
 * перезавантажує модулі, і флоу, початий до правки коду, обривався б на
 * «невідомий state».
 */
export async function authUrl(): Promise<string> {
  const creds = await requireCredentials();
  const state = crypto.randomUUID();
  settingsService.set(STATE_KEY, JSON.stringify({ state, ts: Date.now() }));

  const params = new URLSearchParams({
    client_id: creds.clientId,
    redirect_uri: creds.redirectUri,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });

  return `${AUTH_ENDPOINT}?${params}`;
}

function checkState(state: string | null): boolean {
  const raw = settingsService.get(STATE_KEY);
  if (!raw || !state) return false;
  try {
    const parsed = JSON.parse(raw) as { state: string; ts: number };
    // Пів години на те, щоб пройти згоду, — з запасом навіть на вхід у чужий акаунт.
    if (Date.now() - parsed.ts > 30 * 60_000) return false;
    return parsed.state === state;
  } catch {
    return false;
  }
}

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  error?: string;
  error_description?: string;
};

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });

  const payload = (await res.json().catch(() => ({}))) as TokenResponse;
  if (!res.ok || payload.error) {
    throw new YouTubeError(
      payload.error_description || payload.error || `Google відповів ${res.status}`,
      res.status,
    );
  }
  return payload;
}

/** Код зі згоди → токени. Викликається з ендпоінта, на який Google повертає людину. */
export async function completeAuth(code: string, state: string | null): Promise<Channel | null> {
  if (!checkState(state)) throw new YouTubeError("прострочений або чужий запит на підключення");
  settingsService.set(STATE_KEY, "");

  const creds = await requireCredentials();
  const payload = await tokenRequest({
    code,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    redirect_uri: creds.redirectUri,
    grant_type: "authorization_code",
  });

  if (!payload.refresh_token) {
    throw new YouTubeError(
      "Google не дав токена оновлення — заберіть доступ застосунку в акаунті й підключіть канал ще раз",
    );
  }

  writeTokens({
    refreshToken: payload.refresh_token,
    accessToken: payload.access_token ?? null,
    expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000 - 60_000,
    scope: payload.scope ?? SCOPES.join(" "),
    channelId: null,
    channelTitle: null,
    connectedAt: Date.now(),
  });

  // Ім'я каналу — не прикраса: у людини їх кілька, і показати треба той, куди
  // насправді поїде відео.
  return await refreshChannel().catch(() => null);
}

/**
 * Свіжий токен доступу.
 *
 * Час життя — година, а вивантаження шістдесяти мегабайтів на повільному каналі
 * може її й перетнути, тому запас у хвилину закладено в `expiresAt`.
 */
export async function accessToken(): Promise<string> {
  const tokens = readTokens();
  if (!tokens) throw new YouTubeError("канал не підключено");
  if (tokens.accessToken && Date.now() < tokens.expiresAt) return tokens.accessToken;

  const creds = await requireCredentials();
  const payload = await tokenRequest({
    refresh_token: tokens.refreshToken,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    grant_type: "refresh_token",
  });

  if (!payload.access_token) throw new YouTubeError("Google не дав токена доступу");

  writeTokens({
    ...tokens,
    accessToken: payload.access_token,
    expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000 - 60_000,
  });

  return payload.access_token;
}

// ── виклики API ─────────────────────────────────────────────────────────────

type ApiError = {
  error?: { message?: string; errors?: { reason?: string }[]; code?: number };
};

/** Розібрана відмова Google. Окремо від кидання — її ще треба порахувати. */
async function failure(res: Response, fallback: string): Promise<YouTubeError> {
  const text = await res.text().catch(() => "");
  let message = fallback;
  let reason: string | null = null;

  try {
    const parsed = JSON.parse(text) as ApiError;
    if (parsed.error?.message) message = parsed.error.message;
    reason = parsed.error?.errors?.[0]?.reason ?? null;
  } catch {
    if (text.trim()) message = text.slice(0, 400);
  }

  return new YouTubeError(message, res.status, reason);
}

async function fail(res: Response, fallback: string): Promise<never> {
  throw await failure(res, fallback);
}

/**
 * Відмова саме через добову квоту.
 *
 * `rateLimitExceeded` сюди не входить навмисно: це «занадто часто», а не
 * «на сьогодні все», і минає воно за секунди.
 */
const isQuotaError = (error: YouTubeError): boolean =>
  error.reason === "quotaExceeded" || error.reason === "dailyLimitExceeded";

/**
 * Хто платить за запит.
 *
 * Списуємо ПІСЛЯ відповіді й лише тоді, коли Google запит виконав: відмова
 * через вичерпану квоту сама квоти не коштує. Зате вона коштує нам знання —
 * наш підрахунок відстав, і про це треба записати окремо.
 */
function account(op: QuotaOp, spend: Spend, error?: YouTubeError) {
  if (!error) {
    charge(op, spend);
    return;
  }
  if (isQuotaError(error)) markExhausted(spend.note ?? op);
  else charge(op, spend);
}

/** Кому приписати витрату: задача й те, що людина впізнає в списку. */
type Spend = { jobId?: string | null; note?: string | null };

async function api<T>(
  url: string,
  op: QuotaOp,
  init?: RequestInit,
  spend: Spend = {},
): Promise<T> {
  const token = await accessToken();
  const res = await fetch(url, {
    ...init,
    headers: { ...(init?.headers ?? {}), authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const error = await failure(res, `YouTube відповів ${res.status}`);
    account(op, spend, error);
    throw error;
  }

  account(op, spend);
  return (await res.json()) as T;
}

/** Канал, до якого прив'язані токени. Кешується в тому ж записі, що й вони. */
export async function refreshChannel(): Promise<Channel | null> {
  const data = await api<{ items?: { id: string; snippet?: { title?: string } }[] }>(
    `${API}/channels?part=snippet&mine=true`,
    "channels.list",
  );

  const item = data.items?.[0];
  if (!item) return null;

  const channel: Channel = {
    id: item.id,
    title: item.snippet?.title ?? item.id,
    url: `https://www.youtube.com/channel/${item.id}`,
  };

  const tokens = readTokens();
  if (tokens) writeTokens({ ...tokens, channelId: channel.id, channelTitle: channel.title });

  return channel;
}

/**
 * Стан підключення для панелі.
 *
 * Мережу тут не чіпаємо: цей запит малює екран і має відповідати миттєво навіть
 * тоді, коли інтернету немає. Ім'я каналу береться з того, що зберегли при
 * підключенні.
 */
export async function youtubeStatus(): Promise<YouTubeStatus> {
  const creds = await loadCredentials();
  const tokens = readTokens();

  return {
    configured: Boolean(creds),
    connected: Boolean(tokens),
    channel:
      tokens?.channelId && tokens.channelTitle
        ? {
            id: tokens.channelId,
            title: tokens.channelTitle,
            url: `https://www.youtube.com/channel/${tokens.channelId}`,
          }
        : null,
    redirectUri: redirectUri(),
    credentialsFile: credentialsPath(),
    scopes: SCOPES,
    connectedAt: tokens?.connectedAt ?? null,
    canManage: mayManage(tokens),
    problem: creds
      ? null
      : `немає client_secret: покладіть файл із Google Cloud у ${credentialsPath()}`,
  };
}

// ── вивантаження ────────────────────────────────────────────────────────────

export type VideoMeta = {
  title: string;
  description: string;
  tags: string[];
  categoryId: string;
  privacyStatus: "private" | "unlisted" | "public";
  /** ISO-час відкладеної публікації. Разом із ним приватність мусить бути `private`. */
  publishAt?: string | null;
  madeForKids: boolean;
  language?: string | null;
};

export type UploadedVideo = {
  id: string;
  url: string;
  privacyStatus: string;
  publishAt: string | null;
  uploadStatus: string | null;
};

export const videoUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const videoStudioUrl = (id: string) => `https://studio.youtube.com/video/${id}/edit`;

function snippetOf(meta: VideoMeta) {
  return {
    snippet: {
      title: meta.title,
      description: meta.description,
      tags: meta.tags,
      categoryId: meta.categoryId,
      ...(meta.language
        ? { defaultLanguage: meta.language, defaultAudioLanguage: meta.language }
        : {}),
    },
    status: {
      // Відкладена публікація існує лише для прихованого відео: YouTube
      // відхиляє publishAt на всьому, що вже видно.
      privacyStatus: meta.publishAt ? "private" : meta.privacyStatus,
      ...(meta.publishAt ? { publishAt: meta.publishAt } : {}),
      // Поле обов'язкове для вивантаження через API: без явної відповіді
      // YouTube позначає відео як таке, що потребує уточнення, і ховає його.
      selfDeclaredMadeForKids: meta.madeForKids,
      embeddable: true,
    },
  };
}

/**
 * Відкриває сесію докачки й повертає адресу, у яку ллються частини.
 *
 * Тут же списуються всі 1600 одиниць — і саме тут, а не після останньої
 * частини: для Google `videos.insert` стався в цю мить, і обірване на
 * половині вивантаження квоти вже не поверне.
 */
async function openSession(
  meta: VideoMeta,
  size: number,
  signal?: AbortSignal,
  spend: Spend = {},
): Promise<string> {
  const token = await accessToken();
  const res = await fetch(`${UPLOAD}/videos?uploadType=resumable&part=snippet,status`, {
    method: "POST",
    signal,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "x-upload-content-length": String(size),
      "x-upload-content-type": "video/mp4",
    },
    body: JSON.stringify(snippetOf(meta)),
  });

  if (!res.ok) {
    const error = await failure(res, `не вдалось відкрити вивантаження (${res.status})`);
    account("videos.insert", spend, error);
    throw error;
  }

  account("videos.insert", spend);

  const location = res.headers.get("location");
  if (!location) throw new YouTubeError("Google не повернув адреси вивантаження");
  return location;
}

/** Скільки байтів сервер уже прийняв. `null` — сесія вже завершена. */
async function committed(
  session: string,
  size: number,
  signal?: AbortSignal,
): Promise<number | null> {
  const res = await fetch(session, {
    method: "PUT",
    signal,
    headers: { "content-range": `bytes */${size}` },
  });

  if (res.status === 200 || res.status === 201) return null;
  if (res.status !== 308) await fail(res, `сесія вивантаження відповіла ${res.status}`);

  const range = res.headers.get("range");
  if (!range) return 0;
  return Number(range.split("-")[1] ?? 0) + 1;
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("скасовано"));
      },
      { once: true },
    );
  });

/**
 * Вивантаження файла частинами.
 *
 * Частинами — не заради прогресу, хоч він і потрібен: на шістдесяти мегабайтах
 * один обірваний запит без докачки означав би почати спочатку. Тут же обрив
 * коштує рівно однієї частини, а скільки байтів дійшло насправді, питаємо в
 * сервера, а не рахуємо самі.
 */
export async function uploadVideo(input: {
  file: string;
  meta: VideoMeta;
  /** Чия це витрата квоти — щоб у книзі витрат стояла задача, а не просто ціна. */
  jobId?: string | null;
  onProgress?: (sent: number, total: number) => void;
  onLog?: (message: string) => void;
  signal?: AbortSignal;
}): Promise<UploadedVideo> {
  const file = bfile(input.file);
  const size = file.size;
  if (!size) throw new YouTubeError(`файл порожній або відсутній: ${input.file}`);

  const session = await openSession(input.meta, size, input.signal, {
    jobId: input.jobId,
    note: input.meta.title,
  });
  input.onLog?.("сесію вивантаження відкрито");

  let offset = 0;
  let attempts = 0;

  while (offset < size) {
    input.signal?.throwIfAborted();

    const end = Math.min(offset + CHUNK, size);
    const res = await fetch(session, {
      method: "PUT",
      signal: input.signal,
      headers: { "content-range": `bytes ${offset}-${end - 1}/${size}` },
      // Шматок читається в пам'ять цілком: `fetch` у Node не приймає лінивий
      // зріз файлу тілом запиту, а CHUNK — вісім мегабайтів.
      body: await file.slice(offset, end).bytes(),
    }).catch((err: unknown) => {
      if (input.signal?.aborted) throw err;
      return null;
    });

    if (res && (res.status === 200 || res.status === 201)) {
      const done = (await res.json()) as {
        id: string;
        status?: { privacyStatus?: string; publishAt?: string; uploadStatus?: string };
      };
      input.onProgress?.(size, size);
      return {
        id: done.id,
        url: videoUrl(done.id),
        privacyStatus: done.status?.privacyStatus ?? input.meta.privacyStatus,
        publishAt: done.status?.publishAt ?? null,
        uploadStatus: done.status?.uploadStatus ?? null,
      };
    }

    if (res && res.status === 308) {
      const range = res.headers.get("range");
      offset = range ? Number(range.split("-")[1] ?? 0) + 1 : end;
      attempts = 0;
      input.onProgress?.(offset, size);
      continue;
    }

    // 4xx, окрім 408 і 429, — це не «спробуй ще раз», а відмова по суті:
    // заборонений скоуп, вичерпана квота, відхилені метадані.
    if (res && res.status < 500 && res.status !== 408 && res.status !== 429) {
      await fail(res, `вивантаження відхилено (${res.status})`);
    }

    if (++attempts >= CHUNK_ATTEMPTS) {
      throw new YouTubeError(
        `частина з ${Math.round(offset / 1e6)} МБ не пішла після ${CHUNK_ATTEMPTS} спроб`,
        res?.status ?? 0,
      );
    }

    const pause = 1000 * 2 ** (attempts - 1);
    input.onLog?.(`обрив на ${Math.round(offset / 1e6)} МБ — повтор через ${pause / 1000} с`);
    await wait(pause, input.signal);

    const received = await committed(session, size, input.signal);
    if (received === null) {
      // Сервер уже все прийняв, а відповідь до нас не доїхала. Мовчки вважати
      // це успіхом не можна: id відео ми не дізнались, і повторне вивантаження
      // зробило б на каналі дубль.
      input.onProgress?.(size, size);
      throw new YouTubeError(
        "вивантаження завершилось, але відповідь загубилась — перевірте канал перед повтором",
      );
    }
    offset = received;
    input.onProgress?.(offset, size);
  }

  throw new YouTubeError("вивантаження закінчилось без відповіді про створене відео");
}

/**
 * Мініатюра йде окремим запитом і вже після відео: до появи id прив'язувати її
 * нема до чого. Обмеження YouTube — два мегабайти, тому вантажимо jpeg.
 */
export async function setThumbnail(
  videoId: string,
  file: string,
  signal?: AbortSignal,
  spend: Spend = {},
): Promise<void> {
  const token = await accessToken();
  const image = bfile(file);
  const type = file.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";

  const res = await fetch(`${UPLOAD}/thumbnails/set?videoId=${videoId}&uploadType=media`, {
    method: "POST",
    signal,
    headers: { authorization: `Bearer ${token}`, "content-type": type },
    body: await image.bytes(),
  });

  if (!res.ok) {
    const error = await failure(res, `мініатюру не прийнято (${res.status})`);
    account("thumbnails.set", spend, error);
    throw error;
  }

  account("thumbnails.set", spend);
}

// ── правка викладеного ──────────────────────────────────────────────────────

/** Стан відео на каналі: те, чим керує поле `status` у YouTube Data API. */
export type VideoStatus = {
  id: string;
  privacyStatus: string;
  /** ISO-час відкладеного виходу. `null` — або вже вийшло, або дати не було. */
  publishAt: string | null;
  uploadStatus: string | null;
  madeForKids: boolean;
  embeddable: boolean;
  license: string;
  publicStatsViewable: boolean;
};

type VideoItem = {
  id: string;
  status?: {
    privacyStatus?: string;
    publishAt?: string | null;
    uploadStatus?: string;
    selfDeclaredMadeForKids?: boolean;
    madeForKids?: boolean;
    embeddable?: boolean;
    license?: string;
    publicStatsViewable?: boolean;
  };
};

const statusOf = (item: VideoItem): VideoStatus => ({
  id: item.id,
  privacyStatus: item.status?.privacyStatus ?? "private",
  publishAt: item.status?.publishAt ?? null,
  uploadStatus: item.status?.uploadStatus ?? null,
  // Перше поле бачить лише власник відео, друге — рішення YouTube; назад ми
  // віддамо саме «заявлене», тож і читаємо в тому ж порядку.
  madeForKids: item.status?.selfDeclaredMadeForKids ?? item.status?.madeForKids ?? false,
  embeddable: item.status?.embeddable ?? true,
  license: item.status?.license ?? "youtube",
  publicStatsViewable: item.status?.publicStatsViewable ?? true,
});

/** Скільки id `videos.list` бере за один раз. Обмеження Google. */
const IDS_PER_CALL = 50;

/**
 * Стан кількох відео одним запитом.
 *
 * `videos.list` коштує одиницю квоти незалежно від того, одне в ньому id чи
 * півсотні. Питати по одному означало б платити рівно стільки разів, скільки в
 * нас відео, — за ту саму відповідь.
 *
 * У мапі лише те, що на каналі справді є: id, якого YouTube не повернув, — це
 * видалене відео, і мовчазний `null` тут кращий за виняток, бо кожен id у
 * пачці живе своїм життям.
 */
export async function videoStatuses(
  ids: string[],
  signal?: AbortSignal,
): Promise<Map<string, VideoStatus>> {
  const found = new Map<string, VideoStatus>();

  for (let i = 0; i < ids.length; i += IDS_PER_CALL) {
    const batch = ids.slice(i, i + IDS_PER_CALL);
    const data = await api<{ items?: VideoItem[] }>(
      `${API}/videos?part=status&id=${batch.map(encodeURIComponent).join(",")}`,
      "videos.list",
      { signal },
    );

    for (const item of data.items ?? []) found.set(item.id, statusOf(item));
  }

  return found;
}

/** Що зараз із відео на каналі. `null` — його там немає. */
export async function videoStatus(
  videoId: string,
  signal?: AbortSignal,
): Promise<VideoStatus | null> {
  const found = await videoStatuses([videoId], signal);
  return found.get(videoId) ?? null;
}

/**
 * Перенести вихід запланованого відео.
 *
 * Стан читається перед правкою не заради ввічливості, а тому що `videos.update`
 * замінює ЧАСТИНУ цілком: усе, чого не передали в `status`, YouTube скидає в
 * типове. Відправити самий `publishAt` означало б заразом зняти «не для дітей»,
 * вбудовування й ліцензію — тобто мовчки поміняти на каналі те, чого ніхто не
 * чіпав.
 *
 * Переносити можна лише те, що ще не вийшло. Відео, у якого дати немає, — це
 * або вже опубліковане, або приховане без плану: у першому випадку переносити
 * нічого (воно на каналі, і його бачили), у другому дата ставиться разом із
 * рішенням публікувати, а не окремою кнопкою.
 */
export async function rescheduleVideo(
  videoId: string,
  publishAt: string,
  signal?: AbortSignal,
): Promise<VideoStatus> {
  if (!mayManage(readTokens())) {
    throw new YouTubeError(
      "згода каналу видана без права правити викладене — перепідключіть канал у налаштуваннях",
    );
  }

  const at = Date.parse(publishAt);
  if (Number.isNaN(at)) throw new YouTubeError("час публікації не читається");
  if (at <= Date.now()) throw new YouTubeError("новий час виходу вже минув");

  const current = await videoStatus(videoId, signal);
  if (!current) {
    throw new YouTubeError("відео немає на каналі — можливо, його прибрали руками");
  }

  if (!current.publishAt || Date.parse(current.publishAt) <= Date.now()) {
    throw new YouTubeError(
      current.privacyStatus === "private"
        ? "відео лежить приховане без дати виходу — дату дає сама публікація"
        : "відео вже вийшло на канал — переносити нічого",
    );
  }

  const updated = await api<VideoItem>(
    `${API}/videos?part=status`,
    "videos.update",
    {
      method: "PUT",
      signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: videoId,
        status: {
          // Відкладений вихід існує лише для прихованого відео — те саме
          // правило, що й при вивантаженні.
          privacyStatus: "private",
          publishAt: new Date(at).toISOString(),
          selfDeclaredMadeForKids: current.madeForKids,
          embeddable: current.embeddable,
          license: current.license,
          publicStatsViewable: current.publicStatsViewable,
        },
      }),
    },
    { note: "перенесення дати виходу" },
  );

  return statusOf(updated);
}

// ── чужі канали: збір для трендів ───────────────────────────────────────────

/**
 * Усе, що потрібно, аби спостерігати за чужим каналом.
 *
 * Ці виклики — єдине, чим тренди торкаються мережі, і всі вони свідомо дешеві.
 * `search.list` тут немає й не буде: він коштує 100 одиниць за запит, тобто
 * шістнадцяту частину доби за одне питання. Обхід каналу через плейлист
 * завантажень дає ті самі свіжі відео за дві одиниці — у п'ятдесят разів
 * дешевше, і з повною статистикою замість урізаної.
 */

export type ChannelBrief = {
  id: string;
  title: string;
  /** Плейлист завантажень: `UU…` — той самий id каналу з іншою другою літерою. */
  uploads: string;
  handle: string | null;
  thumb: string | null;
  /** Підписники. `null` — канал їх ховає. */
  subs: number | null;
  videoCount: number | null;
  /** Опис каналу. Потрібен лише пошуку — щоб було видно, про що канал. */
  description: string | null;
};

type ChannelItem = {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    customUrl?: string;
    thumbnails?: { default?: { url?: string }; medium?: { url?: string } };
  };
  contentDetails?: { relatedPlaylists?: { uploads?: string } };
  statistics?: { subscriberCount?: string; videoCount?: string; hiddenSubscriberCount?: boolean };
};

const CHANNEL_PARTS = "part=snippet,contentDetails,statistics";

const num = (value: string | undefined): number | null => {
  if (value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

function briefOf(item: ChannelItem): ChannelBrief | null {
  const uploads = item.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) return null;

  return {
    id: item.id,
    title: item.snippet?.title ?? item.id,
    uploads,
    handle: item.snippet?.customUrl ?? null,
    thumb: item.snippet?.thumbnails?.default?.url ?? null,
    subs: item.statistics?.hiddenSubscriberCount ? null : num(item.statistics?.subscriberCount),
    videoCount: num(item.statistics?.videoCount),
    description: item.snippet?.description?.trim() || null,
  };
}

/**
 * Картки багатьох каналів одним запитом.
 *
 * П'ятдесят каналів за ОДНУ одиницю — те, на чому тримається весь пошук ніші.
 * Знайти кандидатів можна безкоштовно, зі сторінки видачі; а от дізнатись про
 * них правду — підписників, кількість відео, плейлист завантажень — інакше
 * коштувало б по одиниці за кожного.
 */
export async function channelBriefs(
  ids: string[],
  signal?: AbortSignal,
): Promise<ChannelBrief[]> {
  if (ids.length === 0) return [];

  const out: ChannelBrief[] = [];

  for (let i = 0; i < ids.length; i += 50) {
    const data = await api<{ items?: ChannelItem[] }>(
      `${API}/channels?${CHANNEL_PARTS}&id=${ids.slice(i, i + 50).join(",")}`,
      "channels.list",
      { signal },
      { note: "пошук каналів ніші" },
    );

    for (const item of data.items ?? []) {
      const brief = briefOf(item);
      if (brief) out.push(brief);
    }
  }

  // Порядок видачі — це і є доречність, і Google його не зберігає: він віддає
  // канали в порядку id. Відновлюємо той, у якому їх знайшли.
  const rank = new Map(ids.map((id, i) => [id, i]));
  return out.sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
}

/**
 * Пошук каналів засобами самого API.
 *
 * СТО ОДИНИЦЬ ЗА ЗАПИТ — шістнадцята частина доби за одне питання, дорожче за
 * два тижні щоденних обходів. Тому це запасний шлях, а не основний: спершу
 * пробуємо ту саму видачу зі сторінки, яка не коштує нічого, і сюди доходимо
 * лише тоді, коли розмітка сторінки змінилась і читати її стало нічим.
 */
export async function searchChannels(query: string, signal?: AbortSignal): Promise<string[]> {
  const data = await api<{ items?: { id?: { channelId?: string } }[] }>(
    `${API}/search?part=snippet&type=channel&maxResults=25&q=${encodeURIComponent(query)}`,
    "search.list",
    { signal },
    { note: `пошук каналів: ${query}` },
  );

  return (data.items ?? [])
    .map((item) => item.id?.channelId)
    .filter((id): id is string => Boolean(id));
}

/**
 * Що саме вписали в поле «канал».
 *
 * Приймаємо все, що можна скопіювати з адресного рядка: посилання на канал, на
 * ручку, на старий `/user/`, або самі `UC…` чи `@handle`. Назву каналу
 * словами — ні, і це не лінощі: пошук за назвою — це `search.list` за сотню
 * одиниць, тобто дорожче за весь щоденний обхід разом узятий. Посилання
 * копіюється за секунду.
 */
type Lookup =
  | { kind: "id"; value: string }
  | { kind: "handle"; value: string }
  | { kind: "user"; value: string }
  | { kind: "page"; value: string };

export function parseChannelQuery(input: string): Lookup | null {
  const raw = input.trim();
  if (!raw) return null;

  if (/^UC[\w-]{20,}$/.test(raw)) return { kind: "id", value: raw };
  if (raw.startsWith("@")) return { kind: "handle", value: raw };

  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let path: string;
  try {
    const parsed = new URL(url);
    if (!/(^|\.)youtube\.com$/i.test(parsed.hostname)) return null;
    path = parsed.pathname;
  } catch {
    return null;
  }

  const channel = /^\/channel\/(UC[\w-]{20,})/.exec(path);
  if (channel) return { kind: "id", value: channel[1]! };

  const handle = /^\/(@[\w.-]+)/.exec(path);
  if (handle) return { kind: "handle", value: handle[1]! };

  const user = /^\/user\/([\w.-]+)/.exec(path);
  if (user) return { kind: "user", value: user[1]! };

  // `/c/CustomName` API не вміє шукати взагалі — жодним параметром. Лишається
  // сама сторінка каналу: id лежить у її розмітці, і читання її нічого не
  // коштує, бо це не Data API.
  if (/^\/c\//.test(path)) return { kind: "page", value: url };

  return null;
}

/**
 * Дістати id каналу зі сторінки.
 *
 * Безкоштовно й повз квоту: це звичайний GET публічної сторінки. Потрібно лише
 * для старих `/c/…` адрес, яких API не розбирає жодним параметром.
 */
async function channelIdFromPage(url: string, signal?: AbortSignal): Promise<string | null> {
  const res = await fetch(url, {
    signal,
    headers: { "accept-language": "en", "user-agent": "Mozilla/5.0" },
  });
  if (!res.ok) return null;

  const html = await res.text();
  return /"(?:channelId|externalId)":"(UC[\w-]{20,})"/.exec(html)?.[1] ?? null;
}

/** Канал за посиланням або ручкою. `null` — такого каналу немає. */
export async function lookupChannel(
  input: string,
  signal?: AbortSignal,
): Promise<ChannelBrief | null> {
  let lookup = parseChannelQuery(input);
  if (!lookup) return null;

  if (lookup.kind === "page") {
    const id = await channelIdFromPage(lookup.value, signal);
    if (!id) return null;
    lookup = { kind: "id", value: id };
  }

  const param =
    lookup.kind === "id"
      ? `id=${encodeURIComponent(lookup.value)}`
      : lookup.kind === "handle"
        ? `forHandle=${encodeURIComponent(lookup.value)}`
        : `forUsername=${encodeURIComponent(lookup.value)}`;

  const data = await api<{ items?: ChannelItem[] }>(
    `${API}/channels?${CHANNEL_PARTS}&${param}`,
    "channels.list",
    { signal },
    { note: "пошук каналу для трендів" },
  );

  const item = data.items?.[0];
  return item ? briefOf(item) : null;
}

/** Ті самі дані, але для каналу, який уже в списку, — на випадок перейменування. */
export async function channelBrief(
  channelId: string,
  signal?: AbortSignal,
): Promise<ChannelBrief | null> {
  const data = await api<{ items?: ChannelItem[] }>(
    `${API}/channels?${CHANNEL_PARTS}&id=${encodeURIComponent(channelId)}`,
    "channels.list",
    { signal },
    { note: "оновлення каналу трендів" },
  );

  const item = data.items?.[0];
  return item ? briefOf(item) : null;
}

/**
 * Свіжі завантаження каналу — одним запитом за одну одиницю.
 *
 * П'ятдесят — межа однієї сторінки, і другої нам не треба: медіана рахується
 * саме по цих п'ятдесяти, а старіше до питання «що зайшло зараз» стосунку не
 * має.
 */
export async function recentUploads(playlistId: string, signal?: AbortSignal): Promise<string[]> {
  const data = await api<{ items?: { contentDetails?: { videoId?: string } }[] }>(
    `${API}/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(playlistId)}`,
    "playlistItems.list",
    { signal },
    { note: "обхід трендів" },
  );

  return (data.items ?? [])
    .map((item) => item.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id));
}

export type VideoFacts = {
  id: string;
  channelId: string;
  title: string;
  publishedAt: number;
  durationSec: number;
  views: number;
  likes: number | null;
  comments: number | null;
  thumb: string | null;
};

type FactsItem = {
  id: string;
  snippet?: {
    channelId?: string;
    title?: string;
    publishedAt?: string;
    thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
  };
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
};

/** `PT1H2M3S` → секунди. Довжина відрізняє шортс від відео, і лише для цього потрібна. */
export function parseDuration(iso: string | undefined): number {
  if (!iso) return 0;
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!m) return 0;
  const [, d, h, min, s] = m;
  return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(min ?? 0) * 60 + Number(s ?? 0);
}

/**
 * Статистика пачкою: до п'ятдесяти відео за одну одиницю квоти.
 *
 * Саме заради цього обхід іде через плейлист, а не через пошук: `search.list`
 * переглядів не віддає взагалі, і за ними все одно довелось би йти сюди.
 */
export async function videoFacts(ids: string[], signal?: AbortSignal): Promise<VideoFacts[]> {
  if (ids.length === 0) return [];

  const out: VideoFacts[] = [];

  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const data = await api<{ items?: FactsItem[] }>(
      `${API}/videos?part=snippet,statistics,contentDetails&id=${batch.join(",")}`,
      "videos.list",
      { signal },
      { note: "обхід трендів" },
    );

    for (const item of data.items ?? []) {
      const publishedAt = Date.parse(item.snippet?.publishedAt ?? "");
      if (!item.snippet?.channelId || Number.isNaN(publishedAt)) continue;

      out.push({
        id: item.id,
        channelId: item.snippet.channelId,
        title: item.snippet.title ?? "",
        publishedAt,
        durationSec: parseDuration(item.contentDetails?.duration),
        views: num(item.statistics?.viewCount) ?? 0,
        likes: num(item.statistics?.likeCount),
        comments: num(item.statistics?.commentCount),
        thumb:
          item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url ?? null,
      });
    }
  }

  return out;
}
