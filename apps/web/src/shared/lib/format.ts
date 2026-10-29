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

/**
 * Точне число, розрядами.
 *
 * Компактне `2k` годиться для таблиць, де важливий порядок величини. Але в
 * живому рядку воно ховає рух: модель пише хвилинами, а на екрані весь цей час
 * стоїть те саме «2k». Тут потрібне кожне значуще число.
 */
export const exactTokens = (n: number): string => n.toLocaleString("uk-UA");

export const money = (usd: number) => `$${usd.toFixed(2)}`;

export const minutes = (sec: number) => `${Math.round(sec / 60)} хв`;

/** `4:07` — для тривалостей, які людина звіряє з плеєром. */
export function clock(sec: number): string {
  // Спершу до цілих секунд — інакше 239.6 с ставало б «3:60», а не «4:00».
  const total = Math.round(sec);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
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

/** Малі файли (знаки, іконки) — у кілобайтах: «0 МБ» про них нічого не каже. */
export const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} КБ` : megabytes(bytes));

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

/**
 * `1,2 млн`, `84 тис.`, `940` — перегляди й підписники в списку.
 *
 * Точність тут шкідлива: між 84 210 і 84 900 переглядами немає різниці, яка
 * щось вирішує, а от рівна колонка з коротких чисел читається згори вниз, а не
 * по одному рядку.
 */
export function count(n: number): string {
  if (n >= 1_000_000) return `${(n / 1e6).toFixed(1).replace(".", ",")} млн`;
  if (n >= 10_000) return `${Math.round(n / 1000)} тис.`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(".", ",")} тис.`;
  return String(n);
}

/** `4,2×` — у скільки разів. Знак множення тут несе весь зміст, тож він не скорочується. */
export const times = (value: number) =>
  `${value >= 10 ? Math.round(value) : value.toFixed(1).replace(".", ",")}×`;

/** `3 дн.`, `18 год`, `щойно` — вік відео в стрічці. */
export function age(hours: number): string {
  if (hours < 1) return "щойно";
  if (hours < 24) return `${Math.round(hours)} год`;
  const days = Math.round(hours / 24);
  return days === 1 ? "вчора" : `${days} дн.`;
}

/**
 * Ціле число з проміжками: 17 384, а не 17384 і не «17 тис.».
 *
 * Підписники й перегляди читають точно — різниця між 1 204 і 1 240 і є та
 * подія, заради якої на сторінку заходять. Скорочення до тисяч цю різницю
 * стирає рівно там, де вона важить найбільше.
 */
export const whole = (n: number): string => Math.round(n).toLocaleString("uk-UA");

/** Приріст зі знаком: «+12», «−3», «0». Знак тут і є сенсом. */
export const delta = (n: number): string =>
  n === 0 ? "0" : `${n > 0 ? "+" : "−"}${whole(Math.abs(n))}`;

/**
 * Дохід каналу: «$1 234,56», а від тисячі — без центів.
 *
 * Не `money`: та — для витрат на моделі, де важить кожен цент і сума мала.
 * Тут розряди потрібніші за центи, і кома — як у решті чисел аналітики.
 */
export const dollars = (usd: number): string =>
  `$${usd.toLocaleString("uk-UA", {
    minimumFractionDigits: usd >= 1000 ? 0 : 2,
    maximumFractionDigits: usd >= 1000 ? 0 : 2,
  })}`;

/** Частка у відсотках із однією цифрою після коми: «4,7 %». */
export const percent = (part: number): string =>
  `${(part * 100).toLocaleString("uk-UA", { maximumFractionDigits: 1 })} %`;

/**
 * Час перегляду: «12,4 год», а до години — «45 хв».
 *
 * Години, а не хвилини: «7 440 хв» ніхто не переводить у голові, а саме
 * годинами YouTube рахує поріг монетизації і саме так це число впізнають.
 */
export function watch(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} хв`;
  const hours = minutes / 60;
  return `${hours.toLocaleString("uk-UA", { maximumFractionDigits: hours < 100 ? 1 : 0 })} год`;
}

/** Зміна у відсотках зі знаком: «+12 %», «−3 %». Для рівних — «0 %». */
export function change(ratio: number): string {
  const pct = Math.round(ratio * 100);
  if (pct === 0) return "0 %";
  return `${pct > 0 ? "+" : "−"}${Math.abs(pct).toLocaleString("uk-UA")} %`;
}

/**
 * Зміна частки у відсоткових пунктах: CTR 4,1 % → 5,3 % — це «+1,2 п.п.», а не
 * «+29 %». Друге теж правда, але читається як щось значно більше, ніж сталося.
 */
export function points(delta: number): string {
  const pp = Math.round(delta * 1000) / 10;
  if (pp === 0) return "0 п.п.";
  return `${pp > 0 ? "+" : "−"}${Math.abs(pp).toLocaleString("uk-UA", { maximumFractionDigits: 1 })} п.п.`;
}

/**
 * День аналітики — `2026-09-12` → «12 вер.».
 *
 * День тут — мітка, а не мить: YouTube рахує добу за своїм часом, і
 * перетворювати її на мить у місцевому поясі означало б зсунути на день.
 */
export const dayLabel = (day: string, withYear = false) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });

const monthName = new Intl.DateTimeFormat("uk-UA", { month: "short", timeZone: "UTC" });

/** Місяць ряду — `2024-05-01` → «трав. 2024». */
export const monthLabel = (day: string) =>
  `${monthName.format(new Date(`${day}T12:00:00Z`))} ${day.slice(0, 4)}`;

/** Кольори термінала (`ESC[33m`) з виводу Remotion чи npm: у тексті помилки вони видні сміттям. */
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;

/** Текст із термінала — без його кольорів. */
export const plain = (text: string) => text.replace(ANSI, "");
