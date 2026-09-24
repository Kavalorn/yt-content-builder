import { asc, eq, sql } from "drizzle-orm";
import type { ChannelSettings } from "@ycb/contracts";
import { config } from "../../../../platform/config";
import { db } from "../../../../platform/database/connection";
import { settingsService } from "../../../settings/public-api";
import { youtubeChannels } from "../persistence/schema";
import { ACTIVE_KEY, ANALYTICS_SCOPE, MANAGE_SCOPE } from "./youtube-api";
import type { OwnChannel, Tokens } from "./youtube-api";
import { effectiveSettings, type StoredSettings } from "../../domain/channel-settings";

/**
 * Підключені канали: хто вони, чим до них стукати і котрий зараз обраний.
 *
 * Тут лише пам'ять — ні походів у Google, ні рішень про те, що робити з
 * протухлою згодою чи з відео каналу, який прибрали. Мережа живе в `auth.ts`,
 * рішення — в `application/channels.ts`.
 */

export type ChannelRow = typeof youtubeChannels.$inferSelect;

/**
 * Канали в тому порядку, у якому їх підключали: перший — той, з якого все почалось.
 *
 * `rowid` — на випадок однакової мітки: порядок у перемикачі не має
 * залежати від того, як база сьогодні відсортувала рівні.
 */
export const listChannels = (): ChannelRow[] =>
  db
    .select()
    .from(youtubeChannels)
    .orderBy(asc(youtubeChannels.addedAt), sql`rowid`)
    .all();

export const getChannel = (id: string | null | undefined): ChannelRow | null =>
  id ? (db.select().from(youtubeChannels).where(eq(youtubeChannels.id, id)).get() ?? null) : null;

/** Ключі каналу. `null` — канал від'єднано або запис не читається. */
export function tokensOf(row: ChannelRow | null): Tokens | null {
  if (!row?.tokensJson) return null;
  try {
    const parsed = JSON.parse(row.tokensJson) as Tokens;
    return parsed.refreshToken ? parsed : null;
  } catch {
    return null;
  }
}

/** Чи можна просто зараз стукати в YouTube від імені каналу. */
export const usable = (row: ChannelRow | null): row is ChannelRow =>
  Boolean(row && tokensOf(row) && !row.problem);

/** Чи є в збереженій згоді право правити вже викладене відео. */
export const mayManage = (tokens: Tokens | null): boolean =>
  Boolean(tokens?.scope?.split(" ").includes(MANAGE_SCOPE));

/**
 * Чи є в збереженій згоді доступ до аналітики.
 *
 * Google дає людині зняти окремі галочки на сторінці згоди, і тоді в записі
 * просто не буде цього скоупу — перевіряти треба саме запис, а не те, що просили.
 */
export const mayAnalyze = (tokens: Tokens | null): boolean =>
  Boolean(tokens?.scope?.split(" ").includes(ANALYTICS_SCOPE));

export function writeTokens(id: string, tokens: Tokens) {
  db.update(youtubeChannels)
    .set({ tokensJson: JSON.stringify(tokens) })
    .where(eq(youtubeChannels.id, id))
    .run();
}

/** Google перестав приймати згоду — або, з `null`, знову приймає. */
export function markProblem(id: string, problem: string | null) {
  db.update(youtubeChannels).set({ problem }).where(eq(youtubeChannels.id, id)).run();
}

/**
 * Записати свіжу згоду.
 *
 * Той самий канал оновлюється, а не заводиться вдруге: id каналу — ключ, і на
 * ньому тримаються відео й історія. Дата появи в списку лишається першою — за
 * нею стоїть порядок каналів у перемикачі, і перепідключення не має його
 * перетасовувати.
 *
 * Пошту без нової не затираємо: згода, видана без неї, — не привід забути ту,
 * яку вже знали.
 */
export function saveGrant(input: {
  channel: OwnChannel;
  email: string | null;
  tokens: Tokens;
  /** Клієнт, яким видано згоду. `null` — спільний із конфігу. */
  clientId: string | null;
  at: number;
}): { added: boolean } {
  const known = getChannel(input.channel.id);
  const values = {
    title: input.channel.title,
    handle: input.channel.handle,
    thumb: input.channel.thumb,
    email: input.email ?? known?.email ?? null,
    tokensJson: JSON.stringify(input.tokens),
    problem: null,
    connectedAt: input.at,
    // Клієнт записується разом із ключами, а не окремо: токен оновлення діє
    // лише з тим клієнтом, що його видав, і розійтись вони не мають права.
    clientId: input.clientId,
  };

  if (known) {
    db.update(youtubeChannels).set(values).where(eq(youtubeChannels.id, known.id)).run();
    return { added: false };
  }

  /*
   * Новий канал — зі своїми значеннями одразу, а не з посиланням на конфіг.
   *
   * Перші значення беруться з конфігу, але записуються в рядок: далі це
   * налаштування саме цього каналу, і правка `config.json` під старий канал
   * його вже не зачепить.
   *
   * Аппа — інакше. Перший канал на чистій базі бере аппу з конфігу (`NULL`):
   * вона і є його аппа, заради неї конфіг і писали. Кожен наступний
   * заводиться без аппи (порожній рядок): стиль чужого каналу в новому —
   * рівно те, заради чого канали й розділяли.
   */
  const own = configSettings();
  const first = listChannels().length === 0;
  db.insert(youtubeChannels)
    .values({
      id: input.channel.id,
      ...values,
      contactEmail: "",
      videoApp: first ? null : "",
      language: own.language,
      categoryId: own.categoryId,
      privacy: own.privacy,
      musicCaption: own.musicCaption,
      musicBpm: own.musicBpm,
      niche: "",
      addedAt: input.at,
    })
    .run();
  return { added: true };
}

/** Канал перейменували чи змінили аватар — підхопити. */
export function updateLook(id: string, channel: OwnChannel) {
  db.update(youtubeChannels)
    .set({ title: channel.title, handle: channel.handle, thumb: channel.thumb })
    .where(eq(youtubeChannels.id, id))
    .run();
}

/**
 * Від'єднати: забрати ключі, лишити канал.
 *
 * Разом із ключами йде й позначка про проблему — від'єднаний канал нічого не
 * просить, крім нового підключення.
 */
export function dropTokens(id: string) {
  db.update(youtubeChannels)
    .set({ tokensJson: null, problem: null })
    .where(eq(youtubeChannels.id, id))
    .run();
}

export function deleteChannel(id: string) {
  db.delete(youtubeChannels).where(eq(youtubeChannels.id, id)).run();
}

/** Пошта для опису. Порожній рядок — блоку не буде. */
export function writeContactEmail(id: string, email: string) {
  db.update(youtubeChannels).set({ contactEmail: email }).where(eq(youtubeChannels.id, id)).run();
}

// ── своє в каналу ───────────────────────────────────────────────────────────

/**
 * Налаштування з конфігу — те, чим жив канал, поки він був один.
 *
 * Для старого каналу це і є його налаштування, доки їх не змінять; для нового
 * — перші значення, які одразу записуються в його рядок.
 */
export function configSettings(): ChannelSettings {
  return {
    language: config.youtube.language || "en",
    categoryId: config.youtube.categoryId || "28",
    privacy: config.youtube.privacy || "private",
    musicCaption: config.music.caption,
    musicBpm: config.music.bpm,
    niche: config.trends?.niche?.trim() ?? "",
  };
}

const stored = (row: ChannelRow): StoredSettings => ({
  language: row.language,
  categoryId: row.categoryId,
  privacy: row.privacy as StoredSettings["privacy"],
  musicCaption: row.musicCaption,
  musicBpm: row.musicBpm,
  niche: row.niche,
});

/**
 * Налаштування каналу — такі, якими він живе, і що з них узято з конфігу.
 *
 * Без каналу взагалі — конфіг: задача, заведена до першого підключення, живе
 * так само, як жила.
 */
export function settingsOf(row: ChannelRow | null) {
  if (!row) return { settings: configSettings(), inherited: [] };
  return effectiveSettings(stored(row), configSettings());
}

export function writeSettings(id: string, patch: Partial<ChannelSettings>) {
  if (Object.keys(patch).length === 0) return;
  db.update(youtubeChannels).set(patch).where(eq(youtubeChannels.id, id)).run();
}

/**
 * Відео-аппа каналу.
 *
 * `null` у рядку — аппа з конфігу (канал із тих часів, коли вона була одна);
 * порожній рядок — аппи ще немає.
 */
export function appOf(row: ChannelRow | null): { app: string | null; inherited: boolean } {
  if (!row || row.videoApp === null) return { app: config.video.app, inherited: true };
  return { app: row.videoApp.trim() || null, inherited: false };
}

/** Порожній рядок — забрати аппу: нові відео каналу тоді не заводяться. */
export function writeApp(id: string, rel: string) {
  db.update(youtubeChannels).set({ videoApp: rel }).where(eq(youtubeChannels.id, id)).run();
}

/** Пошта з конфігу — та, що жила там, поки канал був один. */
const configContact = (): string | null => config.youtube.contactEmail?.trim() || null;

/**
 * Пошта для «Business Inquiries» в описі відео цього каналу.
 *
 * Без каналу взагалі — з конфігу, як і було до того, як каналів стало кілька:
 * опис задачі, заведеної до першого підключення, не має змінитись від того, що
 * тепер рахується інакше.
 */
export function contactOf(row: ChannelRow | null): string | null {
  const own = row?.contactEmail;
  if (own === null || own === undefined) return configContact();
  return own.trim() || null;
}

/** Пошта для опису взята з конфігу, а не задана каналу окремо. */
export const contactInherited = (row: ChannelRow | null): boolean =>
  (row?.contactEmail ?? null) === null && configContact() !== null;

// ── обраний канал ───────────────────────────────────────────────────────────

/**
 * Обраний канал.
 *
 * Записаний id може вже не існувати — канал прибрали зі списку. Тоді обраним
 * вважається перший: на питання «для якого каналу нове відео» не може бути
 * відповіді «ні для якого», поки хоч один канал є.
 */
export function activeChannel(): ChannelRow | null {
  return getChannel(settingsService.get(ACTIVE_KEY)) ?? listChannels()[0] ?? null;
}

export function setActive(id: string) {
  settingsService.set(ACTIVE_KEY, id);
}

/** Зробити канал обраним, якщо обраного ще немає — або записаний уже зник. */
export function ensureActive(id: string) {
  if (!getChannel(settingsService.get(ACTIVE_KEY))) setActive(id);
}

/**
 * Канал, до якого належить задача.
 *
 * Задача без каналу — або з каналом, якого вже немає в списку, — іде за
 * обраним. Друге трапляється, коли канал прибрали: його відео не зникають, а
 * переходять під той канал, на який зараз дивляться, і повертаються назад,
 * щойно канал підключать знову, — бо їхній id нікуди не дівся.
 */
export const channelOfJob = (channelId: string | null | undefined): ChannelRow | null =>
  getChannel(channelId) ?? activeChannel();
