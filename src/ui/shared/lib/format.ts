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

/** Те саме, але з секундами — для виклику, що йде прямо зараз. */
export function stopwatch(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 60) return `${sec} с`;
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export const megabytes = (bytes: number) => `${Math.round(bytes / 1e6)} МБ`;

export const time = (ts: number) => new Date(ts).toLocaleTimeString("uk-UA");

/** `claude-sonnet-4-5-20250929` → `sonnet-4-5`. */
export const shortModel = (model: string | null | undefined) =>
  model?.replace(/^claude-/, "").replace(/-\d{8}$/, "") ?? "—";
