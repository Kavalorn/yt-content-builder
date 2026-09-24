import path from "node:path";
import { config, REPO_ROOT } from "../../../../platform/config";
import { settingsService } from "../../../settings/public-api";
import { charge, markExhausted, type QuotaOp } from "../../application/quota";
import { exists, fileSize, readBytes, readChunk, readJson } from "../../../../platform/files";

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
 * оточення. Токени живуть у таблиці каналів, по рядку на канал, — щоб панель
 * могла показати, КУДИ саме поїде відео і через який акаунт.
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
 * Аналітика каналу: час перегляду, утримання, джерела, аудиторія, покази.
 *
 * Лише читання — і лише аналітика: грошового скоупу (`yt-analytics-monetary`)
 * тут немає, канал не монетизований, а зайвий рядок на сторінці згоди — зайвий
 * привід її не дати. Той самий скоуп відкриває й Reporting API, звідки
 * беруться покази мініатюр і CTR.
 */
export const ANALYTICS_SCOPE = "https://www.googleapis.com/auth/yt-analytics.readonly";

/**
 * Вивантаження, читання каналу, правка вже викладеного, аналітика — і пошта акаунта.
 *
 * Другий скоуп потрібен лише щоб назвати канал; третій — щоб перенести дату
 * виходу запланованому відео. Без нього Google відповідає 403
 * `insufficientPermissions`, і дізнавались би про це посеред переносу.
 * Четвертий — сторінка аналітики: без нього на ній лише лічильники.
 *
 * `openid email` — щоб знати, через який Google-акаунт канал підключено.
 * Жоден скоуп YouTube пошти не віддає, а каналів тепер кілька, і на кожен —
 * свій акаунт: без пошти перед очима на сторінці згоди легко обрати не той.
 * Скоупи ці базові — Google не вимагає для них перевірки застосунку.
 */
export const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  MANAGE_SCOPE,
  ANALYTICS_SCOPE,
  "openid",
  "email",
];

export const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
export const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
export const API = "https://www.googleapis.com/youtube/v3";
export const UPLOAD = "https://www.googleapis.com/upload/youtube/v3";

export const STATE_KEY = "youtube_oauth_state";
/** Котрий канал зараз обраний. Id каналу, а не номер у списку: список міняється. */
export const ACTIVE_KEY = "youtube_active_channel";

/**
 * Частина докачки. Кратна 256 КіБ — цього вимагає протокол; вісім мегабайтів
 * дають десяток оновлень прогресу на типовому відео й не змушують перезаливати
 * півхвилини роботи через один обірваний запит.
 */
export const CHUNK = 8 * 1024 * 1024;

/** Скільки разів пробувати ту саму частину, перш ніж визнати вивантаження невдалим. */
export const CHUNK_ATTEMPTS = 5;

export type Credentials = { clientId: string; clientSecret: string; redirectUri: string };

/** Ключі одного каналу. Решта про канал — назва, пошта, аватар — лежить колонками поруч. */
export type Tokens = {
  refreshToken: string;
  accessToken: string | null;
  /** Мітка часу, після якої токен доступу вважається протухлим. */
  expiresAt: number;
  /**
   * На що саме згода була на момент підключення.
   *
   * Звіряється окремо, бо старий токен про новий скоуп не знає: згода,
   * видана до того, як тут з'явився перенос дати, правити викладене не дасть.
   */
  scope: string;
};

/** Канал очима YouTube: те, що повертає `channels.list` про власника токена. */
export type OwnChannel = { id: string; title: string; handle: string | null; thumb: string | null };

export const channelUrl = (id: string) => `https://www.youtube.com/channel/${id}`;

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

/**
 * Двері назовні.
 *
 * Клієнт розрізаний на частини за тим, чим вони займаються, але для решти
 * застосунку він і далі один модуль: `publishing/public-api` бере все звідси,
 * і жоден виклик не знає, у якому саме файлі лежить його функція.
 */
export * from "./channels";
export * from "./clients";
export * from "./auth";
export * from "./client";
export * from "./upload";
export * from "./videos";
export * from "./discovery";
