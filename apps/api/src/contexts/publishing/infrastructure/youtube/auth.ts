import path from "node:path";
import { config, REPO_ROOT } from "../../../../platform/config";
import { settingsService } from "../../../settings/public-api";
import { exists, readJson } from "../../../../platform/files";
import { AUTH_ENDPOINT, SCOPES, STATE_KEY, TOKEN_ENDPOINT, YouTubeError } from "./youtube-api";
import type { Credentials, Tokens } from "./youtube-api";
import { loadClient, projectOf } from "./clients";
import {
  activeChannel,
  getChannel,
  listChannels,
  markProblem,
  tokensOf,
  usable,
  writeTokens,
  type ChannelRow,
} from "./channels";

/**
 * Згода каналу: секрети, токени, обмін коду.
 *
 * Найдовша частина роботи з YouTube — не вивантаження, а те, що навколо нього:
 * client_secret поза репозиторієм, `state` проти чужого переходу, оновлення
 * токена й перевірка, на що саме згода була на момент підключення.
 *
 * Каналів кілька, і в кожного свої ключі. Застосунок у Google Cloud типово
 * один на всіх — а з ним і одна квота; але каналу можна дати й власний проєкт,
 * і тоді його ключі видає і оновлює вже той, власний клієнт.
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

/**
 * Облікові дані потрібного клієнта: спільного (`null`) чи власного проєкту каналу.
 *
 * Токен оновлення діє лише з тим клієнтом, що його видав, тож тут немає
 * «якого-небудь»: канал, підключений власним проєктом, оновлюється тільки ним.
 */
export async function credentialsFor(clientId: string | null): Promise<Credentials | null> {
  return clientId ? loadClient(clientId, redirectUri()) : loadCredentials();
}

async function requireCredentials(clientId: string | null): Promise<Credentials> {
  const creds = await credentialsFor(clientId);
  if (!creds) {
    throw new YouTubeError(
      clientId
        ? `немає файла клієнта ${clientId} — завантажте client_secret проєкту каналу ще раз`
        : `немає облікових даних застосунку: покладіть client_secret із Google Cloud у ${credentialsPath()}`,
    );
  }
  return creds;
}

/**
 * Чию квоту витрачає клієнт.
 *
 * `null` — спільний проєкт із конфігу; інакше номер проєкту, з якого
 * починається id клієнта. Квота рахується саме за проєктом, а не за клієнтом:
 * так рахує і Google.
 */
export const projectOfClient = (clientId: string | null): string | null =>
  clientId ? projectOf(clientId) : null;

// ── авторизація ─────────────────────────────────────────────────────────────

/** Що лежить у базі між «Підключити» і поверненням від Google. */
type PendingConsent = {
  state: string;
  ts: number;
  /** Канал, який перепідключають. `null` — додають новий. */
  channel: string | null;
  /** Клієнт, яким іде згода. `null` — спільний. */
  client: string | null;
};

/**
 * Посилання, яким людина дає згоду.
 *
 * `access_type=offline` разом із `consent` — єдиний спосіб надійно отримати
 * токен оновлення: на повторній згоді Google його не віддає, і підключення
 * мовчки перетворилось би на годинне, а потім зламалось.
 *
 * `select_account` — бо каналів тепер кілька, і на кожен свій акаунт. Без нього
 * Google мовчки бере той, у який браузер уже увійшов, і «додати другий канал»
 * тихо перепідключало б перший. Коли перепідключають відомий канал, його
 * пошта йде підказкою: Google сам поставить потрібний акаунт першим.
 *
 * Одноразовий `state` лежить у базі, а не в пам'яті процесу: `bun --hot`
 * перезавантажує модулі, і флоу, початий до правки коду, обривався б на
 * «невідомий state».
 */
export async function authUrl(
  channel: ChannelRow | null = null,
  client: string | null = null,
): Promise<string> {
  const creds = await requireCredentials(client);
  const pending: PendingConsent = {
    state: crypto.randomUUID(),
    ts: Date.now(),
    channel: channel?.id ?? null,
    client,
  };
  settingsService.set(STATE_KEY, JSON.stringify(pending));

  const params = new URLSearchParams({
    client_id: creds.clientId,
    redirect_uri: creds.redirectUri,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "select_account consent",
    include_granted_scopes: "true",
    state: pending.state,
  });
  if (channel?.email) params.set("login_hint", channel.email);

  return `${AUTH_ENDPOINT}?${params}`;
}

/** Згода, на яку чекали. `null` — чужа або прострочена. */
function takeState(state: string | null): PendingConsent | null {
  const raw = settingsService.get(STATE_KEY);
  if (!raw || !state) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingConsent>;
    // Пів години на те, щоб пройти згоду, — з запасом навіть на вхід у чужий акаунт.
    if (typeof parsed.ts !== "number" || Date.now() - parsed.ts > 30 * 60_000) return null;
    if (parsed.state !== state) return null;
    return { state, ts: parsed.ts, channel: parsed.channel ?? null, client: parsed.client ?? null };
  } catch {
    return null;
  }
}

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  id_token?: string;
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
    // Код відмови — окремо від тексту: `invalid_grant` означає «згода більше не
    // діє», і відрізняти його від решти треба не за словами.
    throw new YouTubeError(
      payload.error_description || payload.error || `Google відповів ${res.status}`,
      res.status,
      payload.error ?? null,
    );
  }
  return payload;
}

/**
 * Пошта акаунта з `id_token`.
 *
 * Підпис не перевіряється, і це не лінощі: токен прийшов просто з
 * `oauth2.googleapis.com` у відповідь на запит із нашим client_secret, по TLS.
 * Google саме для такого випадку й пише, що перевіряти нема чого.
 */
function emailOf(idToken: string | undefined): string | null {
  const payload = idToken?.split(".")[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email?: unknown;
    };
    return typeof claims.email === "string" && claims.email.includes("@") ? claims.email : null;
  } catch {
    return null;
  }
}

export type Grant = {
  tokens: Tokens;
  /** Пошта Google-акаунта. `null` — Google її не назвав. */
  email: string | null;
  /** Канал, який збирались перепідключити; `null` — додавали новий. */
  meant: string | null;
  /** Клієнт, яким видано згоду. `null` — спільний. */
  client: string | null;
};

/** Код зі згоди → токени й пошта. Що це за канал — питається окремо. */
export async function exchangeCode(code: string, state: string | null): Promise<Grant> {
  const pending = takeState(state);
  if (!pending) throw new YouTubeError("прострочений або чужий запит на підключення");
  settingsService.set(STATE_KEY, "");

  const creds = await requireCredentials(pending.client);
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

  return {
    tokens: {
      refreshToken: payload.refresh_token,
      accessToken: payload.access_token ?? null,
      expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000 - 60_000,
      scope: payload.scope ?? SCOPES.join(" "),
    },
    email: emailOf(payload.id_token),
    meant: pending.channel,
    client: pending.client,
  };
}

// ── токен доступу ───────────────────────────────────────────────────────────

/**
 * Від чийого імені йти.
 *
 * Названий канал — лише він: відео каналу А не можна вантажити ключем каналу Б,
 * навіть якщо ключ А протух. Не названий — годиться будь-який живий, спершу
 * обраний: так ходить розвідка, якій потрібні лише публічні дані чужих каналів.
 */
function pick(channelId: string | null | undefined): ChannelRow {
  if (channelId) {
    const row = getChannel(channelId);
    if (!row) throw new YouTubeError("такого каналу немає серед підключених");
    return row;
  }

  const active = activeChannel();
  if (usable(active)) return active;
  const any = listChannels().find(usable);
  if (any) return any;
  if (active) return active;
  throw new YouTubeError("канал не підключено");
}

/** Що сказати людині про канал, до якого нема чим постукати. */
const deadEnd = (row: ChannelRow): string =>
  row.problem
    ? `«${row.title}»: ${row.problem}`
    : `«${row.title}» від'єднано — підключіть його знову в налаштуваннях`;

/**
 * Свіжий токен доступу.
 *
 * Час життя — година, а вивантаження шістдесяти мегабайтів на повільному каналі
 * може її й перетнути, тому запас у хвилину закладено в `expiresAt`.
 *
 * Відмову `invalid_grant` записуємо на канал. Вона не минає сама — згода або
 * протухла (застосунок у режимі Testing дає їй сім днів), або її відкликали, —
 * і без позначки про неї дізнавались би посеред кожної наступної публікації.
 * З позначкою — ще до кнопки, зі сторінки налаштувань.
 */
export async function accessToken(channelId?: string | null): Promise<string> {
  return (await authFor(channelId)).token;
}

/**
 * Токен разом із тим, чию квоту він витрачає.
 *
 * Квоту списує той, хто вже знає, від чийого імені пішов запит: без каналу
 * під рукою запит міг піти від будь-якого живого, і гадати потім, чий він
 * був, означало б списати квоту не з того проєкту.
 */
export async function authFor(
  channelId?: string | null,
): Promise<{ token: string; channel: string; project: string | null }> {
  const row = pick(channelId);
  const project = projectOfClient(row.clientId);
  const tokens = tokensOf(row);
  if (!tokens || row.problem) throw new YouTubeError(deadEnd(row));
  if (tokens.accessToken && Date.now() < tokens.expiresAt) {
    return { token: tokens.accessToken, channel: row.id, project };
  }

  const creds = await requireCredentials(row.clientId);
  let payload: TokenResponse;
  try {
    payload = await tokenRequest({
      refresh_token: tokens.refreshToken,
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      grant_type: "refresh_token",
    });
  } catch (error) {
    if (error instanceof YouTubeError && error.reason === "invalid_grant") {
      markProblem(row.id, "Google більше не приймає згоду — перепідключіть канал");
      throw new YouTubeError(deadEnd(getChannel(row.id) ?? row), error.status, error.reason);
    }
    throw error;
  }

  if (!payload.access_token) throw new YouTubeError("Google не дав токена доступу");

  writeTokens(row.id, {
    ...tokens,
    accessToken: payload.access_token,
    expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000 - 60_000,
  });

  return { token: payload.access_token, channel: row.id, project };
}
