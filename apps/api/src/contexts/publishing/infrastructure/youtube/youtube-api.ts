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

export const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
export const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
export const API = "https://www.googleapis.com/youtube/v3";
export const UPLOAD = "https://www.googleapis.com/upload/youtube/v3";

export const TOKENS_KEY = "youtube_tokens";
export const STATE_KEY = "youtube_oauth_state";

/**
 * Частина докачки. Кратна 256 КіБ — цього вимагає протокол; вісім мегабайтів
 * дають десяток оновлень прогресу на типовому відео й не змушують перезаливати
 * півхвилини роботи через один обірваний запит.
 */
export const CHUNK = 8 * 1024 * 1024;

/** Скільки разів пробувати ту саму частину, перш ніж визнати вивантаження невдалим. */
export const CHUNK_ATTEMPTS = 5;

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

/**
 * Двері назовні.
 *
 * Клієнт розрізаний на чотири частини за тим, чим вони займаються, але для
 * решти застосунку він і далі один модуль: `publishing/public-api` бере все
 * звідси, і жоден виклик не знає, у якому саме файлі лежить його функція.
 */
export * from "./auth";
export * from "./client";
export * from "./upload";
export * from "./videos";
export * from "./discovery";
