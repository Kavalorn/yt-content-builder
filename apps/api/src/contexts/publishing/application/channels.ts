import type { ChannelSettings, ChannelState, YouTubeChannel, YouTubeStatus } from "@ycb/contracts";
import { adoptUnbound, appProblem, jobsPerChannel } from "../../production/public-api";
import { ResearchBridge } from "../../research/public-api";
import { checkSettings } from "../domain/channel-settings";
import { affordable, quotaState } from "./quota";
import {
  activeChannel,
  appOf,
  authUrl,
  channelOfJob,
  channelUrl,
  contactInherited,
  contactOf,
  credentialsPath,
  deleteChannel,
  dropTokens,
  ensureActive,
  exchangeCode,
  getChannel,
  listChannels,
  listClients,
  loadCredentials,
  mayAnalyze,
  mayManage,
  ownChannel,
  parseClient,
  projectOf,
  projectOfClient,
  redirectUri,
  refreshLook,
  saveClient,
  saveGrant,
  SCOPES,
  setActive,
  settingsOf,
  tokensOf,
  usable,
  writeApp,
  writeContactEmail,
  writeSettings,
  YouTubeError,
  type ChannelRow,
} from "../infrastructure/youtube/youtube-api";

/**
 * Канали: який обраний, як додати ще один і що буває з відео, коли канал іде.
 *
 * Обраний канал — не налаштування відображення, а відповідь на питання «для
 * кого робиться нове відео». Від нього залежить, які відео видно в списку й
 * календарі й чию аналітику показано. Від нього НЕ залежить, куди поїде вже
 * заведене відео: воно пам'ятає свій канал, і перемикання посеред рендеру не
 * має відправити його на чужий.
 */

const stateOf = (row: ChannelRow): ChannelState => {
  if (!tokensOf(row)) return "off";
  return row.problem ? "broken" : "ok";
};

/**
 * Скільки відео в кожного каналу — так, як їх показує список.
 *
 * Задачі без каналу й задачі каналу, якого вже немає, у списку стоять під
 * обраним, тож і рахуються до нього: число в перемикачі має збігатися з тим,
 * що людина побачить, перемкнувшись.
 */
function jobCounts(rows: ChannelRow[], active: ChannelRow | null): Map<string, number> {
  const raw = jobsPerChannel();
  const known = new Set(rows.map((r) => r.id));
  const counts = new Map<string, number>();

  let stray = 0;
  for (const [channel, n] of raw) {
    if (channel && known.has(channel)) counts.set(channel, n);
    else stray += n;
  }
  if (active) counts.set(active.id, (counts.get(active.id) ?? 0) + stray);
  return counts;
}

function viewOf(row: ChannelRow, counts: Map<string, number>): YouTubeChannel {
  const tokens = tokensOf(row);
  const { settings, inherited } = settingsOf(row);
  const { app, inherited: appInherited } = appOf(row);
  return {
    id: row.id,
    title: row.title,
    handle: row.handle,
    thumb: row.thumb,
    url: channelUrl(row.id),
    email: row.email,
    state: stateOf(row),
    // Проблема від'єднаного каналу вже нічого не означає: його підключать наново.
    problem: tokens ? row.problem : null,
    canManage: mayManage(tokens),
    canAnalyze: mayAnalyze(tokens),
    connectedAt: row.connectedAt,
    contactEmail: contactOf(row),
    contactInherited: contactInherited(row),
    jobs: counts.get(row.id) ?? 0,
    settings,
    inherited,
    app,
    appInherited,
    client: {
      own: row.clientId !== null,
      project: projectOfClient(row.clientId),
      clientId: row.clientId,
    },
  };
}

/**
 * Канали для панелі.
 *
 * Мережу тут не чіпаємо: цей запит малює екран і має відповідати миттєво навіть
 * тоді, коли інтернету немає. Усе, що тут є, записано в мить підключення, а
 * протухлу згоду позначає сам виклик, що на неї наткнувся.
 */
export async function youtubeStatus(): Promise<YouTubeStatus> {
  const creds = await loadCredentials();
  const rows = listChannels();
  const active = activeChannel();
  const counts = jobCounts(rows, active);
  const channels = rows.map((row) => viewOf(row, counts));
  const current = channels.find((c) => c.id === active?.id) ?? null;

  return {
    configured: Boolean(creds),
    channels,
    active: current?.id ?? null,
    channel: current,
    connected: current?.state === "ok",
    redirectUri: redirectUri(),
    credentialsFile: credentialsPath(),
    scopes: SCOPES,
    problem: creds
      ? null
      : `немає client_secret: покладіть файл із Google Cloud у ${credentialsPath()}`,
    clients: listClients().map((clientId) => ({ clientId, project: projectOf(clientId) })),
  };
}

/** Канал задачі — таким, яким його покаже панель публікації. */
export function channelOf(channelId: string | null | undefined): YouTubeChannel | null {
  const row = channelOfJob(channelId);
  if (!row) return null;
  return viewOf(row, jobCounts(listChannels(), activeChannel()));
}

/** Канал рівно з цим id — без запасного обраного. `null` — такого немає. */
export function findChannel(id: string | null | undefined): YouTubeChannel | null {
  const row = getChannel(id);
  return row ? viewOf(row, jobCounts(listChannels(), activeChannel())) : null;
}

/** Чи є хоч один канал, від імені якого можна піти в YouTube. */
export const hasLiveChannel = (): boolean => listChannels().some(usable);

/** Живі канали — ті, чиї числа можна знімати просто зараз. */
export const liveChannels = (): string[] => listChannels().filter(usable).map((r) => r.id);

/** Усі канали списку — живі й від'єднані: новини, наприклад, ключа не потребують. */
export const channelIds = (): string[] => listChannels().map((r) => r.id);

/** Канал, названий явно, або обраний. `null` — каналів немає зовсім. */
export const channelOrActive = (id: string | null | undefined): string | null =>
  getChannel(id)?.id ?? activeChannel()?.id ?? null;

// ── підключення ─────────────────────────────────────────────────────────────

/**
 * Посилання на згоду: для нового каналу або, з id, для перепідключення відомого.
 *
 * `client` — через який проєкт іти: `undefined` — через той, яким канал уже
 * підключено (новий — через спільний), `null` — через спільний, id — через
 * власний проєкт. Перепідключення без явного вибору не міняє проєкт каналу
 * мовчки: інакше «перепідключити» перекладало б його квоту на спільну.
 */
export async function consentUrl(
  channelId?: string | null,
  client?: string | null,
): Promise<string> {
  const known = channelId ? getChannel(channelId) : null;
  if (channelId && !known) throw new YouTubeError("такого каналу немає серед підключених");
  const via = client === undefined ? (known?.clientId ?? null) : client;
  if (via && !listClients().includes(via)) {
    throw new YouTubeError("такого клієнта немає — завантажте client_secret проєкту ще раз", 404);
  }
  return authUrl(known, via);
}

/**
 * Власний проєкт Google Cloud: записати його клієнт і одразу дати посилання на
 * згоду через нього.
 *
 * Одним кроком, бо окремо ці дві дії сенсу не мають: клієнт без згоди нічого
 * не змінює, а згода без клієнта йде через спільний проєкт. `channel` — канал,
 * який переводять на цей проєкт; без нього — додають новий канал.
 */
export async function addClient(
  raw: unknown,
  channelId?: string | null,
): Promise<{ clientId: string; project: string; url: string; redirectListed: boolean }> {
  let body = raw;
  if (typeof raw === "string") {
    try {
      body = JSON.parse(raw);
    } catch {
      throw new YouTubeError("це не JSON — вставте файл client_secret із Google Cloud цілком");
    }
  }
  const parsed = parseClient(body);
  if (!parsed) {
    throw new YouTubeError(
      "у файлі немає client_id і client_secret — це точно client_secret із Google Cloud?",
    );
  }
  if (channelId && !getChannel(channelId)) {
    throw new YouTubeError("такого каналу немає серед підключених", 404);
  }
  saveClient(parsed);
  const url = await consentUrl(channelId ?? null, parsed.clientId);
  return {
    clientId: parsed.clientId,
    project: projectOf(parsed.clientId),
    url,
    // Клієнт із консолі часто без нашої адреси повернення — тоді Google
    // відмовить на своїй сторінці словами redirect_uri_mismatch. Сказати про
    // це варто до того, як людина туди піде.
    redirectListed: parsed.redirectUris.length === 0 || parsed.redirectUris.includes(redirectUri()),
  };
}

export type Connected = {
  channel: YouTubeChannel;
  added: boolean;
  /**
   * Назва каналу, який збирались перепідключити, коли підключився інший.
   *
   * Google дає вибрати будь-який акаунт, і обраний не той — звичайна справа,
   * коли їх кілька. Мовчки підключити інший канал замість потрібного означало
   * б лишити людину певною, що старий уже на ходу.
   */
  instead: string | null;
};

/**
 * Код зі згоди → канал.
 *
 * Перший канал стає обраним сам: інакше після першого ж підключення питання
 * «для якого каналу нове відео» лишалось би без відповіді. Він же забирає
 * задачі, заведені, поки каналу не було, — іншого каналу, якому вони могли б
 * належати, просто немає. Другий і далі нічого не забирають і обраними не
 * стають: додати канал — не те саме, що перейти на нього.
 */
export async function connectChannel(code: string, state: string | null): Promise<Connected> {
  const grant = await exchangeCode(code, state);
  const token = grant.tokens.accessToken;
  if (!token) throw new YouTubeError("Google не дав токена доступу");

  const own = await ownChannel(token, projectOfClient(grant.client));
  if (!own) {
    throw new YouTubeError(
      "у цього акаунта немає каналу YouTube — оберіть акаунт із каналом або заведіть канал у YouTube",
    );
  }

  const { added } = saveGrant({
    channel: own,
    email: grant.email,
    tokens: grant.tokens,
    clientId: grant.client,
    at: Date.now(),
  });
  ensureActive(own.id);
  if (listChannels().length === 1) {
    adoptUnbound(own.id);
    // Списки конкурентів і джерел, складені ще без каналу, — теж його.
    ResearchBridge.orphans.adopt(own.id);
  }

  const meant = grant.meant ? getChannel(grant.meant) : null;
  const channel = channelOf(own.id);
  if (!channel) throw new YouTubeError("канал підключено, але прочитати його не вдалося");

  return { channel, added, instead: meant && meant.id !== own.id ? meant.title : null };
}

// ── керування ───────────────────────────────────────────────────────────────

function known(id: string): ChannelRow {
  const row = getChannel(id);
  if (!row) throw new YouTubeError("такого каналу немає серед підключених", 404);
  return row;
}

/** Перейти на канал. Вже заведені відео своїх каналів не змінюють. */
export function switchChannel(id: string) {
  setActive(known(id).id);
}

/**
 * Від'єднати: забрати ключі, лишити канал.
 *
 * Канал лишається в списку разом зі своїми відео й історією — від'єднати
 * найчастіше хочуть на час, а відео й числа каналу не мають зникати від того,
 * що до нього тимчасово нема чим постукати.
 */
export function disconnectChannel(id: string) {
  dropTokens(known(id).id);
}

/**
 * Прибрати зі списку зовсім.
 *
 * Лише від'єднаний: два кроки замість одного, бо прибраний канал забирає з
 * перемикача й свої відео — вони переходять під обраний. Нічого при цьому не
 * стирається: ні відео, ні історія аналітики. Id каналу в них лишається, і
 * підключений знову канал забере все своє назад.
 */
export function forgetChannel(id: string) {
  const row = known(id);
  if (tokensOf(row)) {
    throw new YouTubeError("спершу від'єднайте канал — прибрати можна лише від'єднаний", 409);
  }
  deleteChannel(row.id);
}

/** Що схоже на пошту. Кутових дужок YouTube в описі не приймає — тож і тут їм не місце. */
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/**
 * Пошта для «Business Inquiries».
 *
 * Порожньо — блоку в описах каналу не буде. Уже зібрані описи відео, що ще
 * не поїхали, підхоплять нову пошту самі: блок у них підміняється під час
 * читання картки, а не переписується тут у кожній задачі.
 */
export function setChannelContact(id: string, raw: unknown) {
  const row = known(id);
  if (raw !== null && typeof raw !== "string") throw new YouTubeError("пошта має бути рядком");
  const email = (raw ?? "").trim();
  if (email && !EMAIL.test(email)) throw new YouTubeError("це не схоже на пошту");
  writeContactEmail(row.id, email);
}

/** Перечитати назву й аватар — коштує одиницю квоти. */
export async function refreshChannel(id: string) {
  await refreshLook(known(id).id);
}

// ── своє в каналу ───────────────────────────────────────────────────────────

/** Мова, категорія, приватність, стиль підкладки, ніша — латкою. */
export function setChannelSettings(id: string, raw: unknown) {
  const row = known(id);
  const checked = checkSettings(raw);
  if (!checked.ok) throw new YouTubeError(checked.error);
  writeSettings(row.id, checked.value);
}

/**
 * Відео-аппа каналу. Порожньо — забрати: нові відео каналу тоді не заводяться.
 *
 * Уже заведені відео свою аппу не міняють: їхні файли лежать там, де вони
 * робились, і переїзд каналу на іншу аппу не має їх загубити.
 */
export function setChannelApp(id: string, raw: unknown) {
  const row = known(id);
  if (raw !== null && typeof raw !== "string") throw new YouTubeError("аппа — це шлях");
  const rel = (raw ?? "").trim();
  if (rel) {
    const problem = appProblem(rel);
    if (problem) throw new YouTubeError(problem);
  }
  writeApp(row.id, rel);
}

/**
 * Своє в каналу задачі — для сусідів: мова й категорія для публікації, стиль
 * для підкладки, ніша для ідей, аппа для нового відео.
 *
 * Канал задачі, а не обраний — з тієї ж причини, що й пошта для опису: відео
 * могли завести для іншого каналу, ніж той, на який зараз дивляться.
 */
export function channelSetup(channelId: string | null | undefined): {
  channel: string | null;
  title: string | null;
  settings: ChannelSettings;
  app: string | null;
} {
  const row = channelOfJob(channelId);
  return {
    channel: row?.id ?? null,
    title: row?.title ?? null,
    settings: settingsOf(row).settings,
    app: appOf(row).app,
  };
}

/** Проєкт, чию квоту витрачає канал. `null` — спільний. */
export const projectOfChannel = (channelId: string | null | undefined): string | null =>
  projectOfClient(channelOfJob(channelId)?.clientId ?? null);

/** Квота проєкту каналу — ту саму бачить і людина в його смужці. */
export const quotaOfChannel = (channelId: string | null | undefined, now?: number) =>
  quotaState(projectOfChannel(channelId), now);

/** Чи вистачить квоти каналу на фонову роботу, не чіпаючи відкладеного під публікацію. */
export const affordableFor = (channelId: string | null | undefined, units: number): boolean =>
  affordable(units, projectOfChannel(channelId));
