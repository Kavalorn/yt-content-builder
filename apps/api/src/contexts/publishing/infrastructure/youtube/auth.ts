import path from "node:path";
import { config, REPO_ROOT } from "../../../../platform/config";
import { settingsService } from "../../../settings/public-api";
import { exists, readJson } from "../../../../platform/files";
import { AUTH_ENDPOINT, MANAGE_SCOPE, SCOPES, STATE_KEY, TOKENS_KEY, TOKEN_ENDPOINT, YouTubeError } from "./youtube-api";
import type { Channel, Credentials, Tokens } from "./youtube-api";
import { api, refreshChannel } from "./client";

/**
 * Згода каналу: секрети, токени, обмін коду.
 *
 * Найдовша частина роботи з YouTube — не вивантаження, а те, що навколо нього:
 * client_secret поза репозиторієм, `state` проти чужого переходу, оновлення
 * токена й перевірка, на що саме згода була на момент підключення.
 */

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

  const credentials = credentialsPath();
  if (!(await exists(credentials))) return null;

  try {
    const raw = (await readJson(credentials)) as Record<string, unknown>;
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

export function writeTokens(tokens: Tokens) {
  settingsService.set(TOKENS_KEY, JSON.stringify(tokens));
}

/** Чи є в збереженій згоді право правити вже викладене відео. */
export const mayManage = (tokens: Tokens | null): boolean =>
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
