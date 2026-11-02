/** Єдиний скоуп, з яким Google пускає до `videos.update`. */
export const MANAGE_SCOPE = "https://www.googleapis.com/auth/youtube";
/** Читання аналітики без грошей: час перегляду, утримання, джерела, аудиторія. */
export const ANALYTICS_SCOPE = "https://www.googleapis.com/auth/yt-analytics.readonly";
/**
 * Дохід — окремим скоупом: без нього Google відмовляє на будь-який звіт, де є
 * гроші. Окремо від `ANALYTICS_SCOPE`, бо на згоді це окрема галочка, і зняту
 * її треба відрізняти від знятої аналітики взагалі.
 */
export const REVENUE_SCOPE = "https://www.googleapis.com/auth/yt-analytics-monetary.readonly";
/** Субтитри: `captions.insert` пускає лише з ним (чи з партнерським), `youtube` йому мало. */
export const CAPTIONS_SCOPE = "https://www.googleapis.com/auth/youtube.force-ssl";

/**
 * Вивантаження, читання каналу, правка викладеного, субтитри, аналітика з
 * доходом — і пошта акаунта, щоб на згоді було видно, котрий із кількох
 * акаунтів обрано.
 */
export const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  MANAGE_SCOPE,
  CAPTIONS_SCOPE,
  ANALYTICS_SCOPE,
  REVENUE_SCOPE,
  "openid",
  "email",
];

export const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
export const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
export const API = "https://www.googleapis.com/youtube/v3";
export const UPLOAD = "https://www.googleapis.com/upload/youtube/v3";
