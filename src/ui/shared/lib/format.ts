/**
 * Форматери.
 *
 * Числа тут великі й різнорідні: мільйони токенів кешу, центи, години рендеру.
 * Кожен формат заведено один раз — інакше в сусідніх таблицях одне й те саме
 * число виглядає по-різному.
 */

export function tokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

export const money = (usd: number) => `$${usd.toFixed(2)}`;

export const minutes = (sec: number) => `${Math.round(sec / 60)} хв`;

/** `4:07` — для тривалостей, які людина звіряє з плеєром. */
export function clock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Скільки триває крок: секунди до хвилини, далі хвилини. */
export function elapsed(ms: number): string {
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec} с`;
  return `${Math.floor(sec / 60)} хв`;
}

/**
 * Те саме, але з секундами — для роботи, що йде прямо зараз.
 *
 * Секунди тут не прикраса: перші пів хвилини кроку — це єдиний знак, що
 * процес узагалі стартував, а рендер і озвучка йдуть годинами, тож після
 * шістдесяти хвилин лічильник переходить на години.
 */
export function stopwatch(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 60) return `${sec} с`;

  const minutes = Math.floor(sec / 60);
  const rest = String(sec % 60).padStart(2, "0");
  if (minutes < 60) return `${minutes}:${rest}`;

  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${rest}`;
}

/**
 * Тривалість для читання, не для звірки з таймером: «2 год 15 хв», «9 хв».
 *
 * Використовується для прогнозів, а прогноз із точністю до секунди —
 * самообман: вибірка з десяти прогонів дає розкид у хвилини.
 */
export function span(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s} с`;

  const minutes = Math.round(s / 60);
  if (minutes < 60) return `${minutes} хв`;

  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} год ${rest} хв` : `${Math.floor(minutes / 60)} год`;
}

export const megabytes = (bytes: number) => `${Math.round(bytes / 1e6)} МБ`;

export const time = (ts: number) => new Date(ts).toLocaleTimeString("uk-UA");

/** `14:32` — час, до якого щось буде готове. Секунди в прогнозі — самообман. */
export const hhmm = (ts: number) =>
  new Date(ts).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });

/** `22 серп.` — дата в списку, де рік однаковий у всіх рядків. */
export const day = (ts: number) =>
  new Date(ts).toLocaleDateString("uk-UA", { day: "numeric", month: "short" });

/** `22 серп., 14:30` — там, де година має значення: відкладена публікація. */
export const stamp = (ts: number) =>
  new Date(ts).toLocaleString("uk-UA", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/** `claude-sonnet-4-5-20250929` → `sonnet-4-5`. */
export const shortModel = (model: string | null | undefined) =>
  model?.replace(/^claude-/, "").replace(/-\d{8}$/, "") ?? "—";
