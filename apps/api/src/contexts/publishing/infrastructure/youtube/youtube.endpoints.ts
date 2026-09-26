/** Єдиний скоуп, з яким Google пускає до `videos.update`. */
export const MANAGE_SCOPE = "https://www.googleapis.com/auth/youtube";
/** Лише читання аналітики: грошового скоупу немає — зайвий рядок на згоді був би приводом її не дати. */
export const ANALYTICS_SCOPE = "https://www.googleapis.com/auth/yt-analytics.readonly";

/**
 * Вивантаження, читання каналу, правка викладеного, аналітика — і пошта
 * акаунта, щоб на згоді було видно, котрий із кількох акаунтів обрано.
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
