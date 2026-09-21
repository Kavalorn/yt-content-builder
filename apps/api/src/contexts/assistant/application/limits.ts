import { singleton } from "../../../platform/singleton";
import { settingsService } from "../../settings/public-api";
import { jobsForLimits as jobs, journal } from "../deps";

/**
 * Продовження після ліміту моделі.
 *
 * Ліміт — не помилка конвеєра, а пауза: за годину-другу він відпускає, і
 * задача може йти далі з того самого кроку. Досі вона просто лишалась
 * упалою, і про це дізнавались уранці, коли відео мало вже бути на каналі.
 *
 * СТЕЖИМО РЕТРАЄМ, А НЕ ОПИТУВАННЯМ. Спокуса зробити «монітор» — раз на п'ять
 * хвилин смикати модель дешевим запитом і дивитись, чи відповість. Але виклик,
 * що впирається в ліміт, коштує НУЛЬ: він падає до того, як щось порахують.
 * Тобто найдешевша перевірка — це сама спроба продовжити. Тому тут немає
 * жодного зайвого звернення: дочекались години, спробували крок; не пустило —
 * чекаємо далі, з довшою паузою.
 *
 * ЧАС ВІДНОВЛЕННЯ беремо з тексту помилки, якщо він там є. Формат цього тексту
 * ніде не обіцяний, тож розбір навмисно всеїдний, а на випадок, коли не
 * розпізналось нічого, є проста драбинка пауз.
 */

/** Як часто дивимось, чи комусь пора. Дешево: це запит до власної бази. */
const TICK_MS = 60_000;

/** Драбинка пауз, якщо в помилці не було години відновлення. */
const WAITS_MIN = [15, 30, 60, 120];

/** Скільки разів пробуємо, перш ніж лишити задачу впалою по-справжньому. */
const TRIES_MAX = 8;

/** Запас після часу відновлення: межа рахується не за нашим годинником. */
const SLACK_MS = 60_000;

export const autoResume = (): boolean => settingsService.flag("autoResumeOnLimit");

export const setAutoResume = (on: boolean) => settingsService.setFlag("autoResumeOnLimit", on);

/**
 * Коли ліміт відпустить, за текстом помилки.
 *
 * Порядок спроб — від найнадійнішого до найзагальнішого: мітка часу, яку не
 * треба тлумачити; ISO-дата; година на кшталт «resets 3pm»; і нарешті «try
 * again in 45 minutes». Усе, що не розпізналось, — `null`, і це нормально.
 */
export function parseResetAt(text: string, now = Date.now()): number | null {
  // `usage limit reached|1787412345` — секунди епохи одразу після труби.
  const stamp = /\|\s*(\d{10,13})\b/.exec(text);
  if (stamp) {
    const raw = Number(stamp[1]);
    const ms = raw > 1e12 ? raw : raw * 1000;
    if (ms > now) return ms;
  }

  const iso = /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?/.exec(text);
  if (iso) {
    const ms = Date.parse(iso[0]);
    if (Number.isFinite(ms) && ms > now) return ms;
  }

  // «resets at 3pm», «resets 15:00», «will reset at 3:30 pm».
  const clock = /reset[s]?(?:\s+at)?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(text);
  if (clock) {
    let hour = Number(clock[1]);
    const minute = Number(clock[2] ?? 0);
    const half = clock[3]?.toLowerCase();

    if (half === "pm" && hour < 12) hour += 12;
    if (half === "am" && hour === 12) hour = 0;

    if (hour <= 23 && minute <= 59) {
      const at = new Date(now);
      at.setHours(hour, minute, 0, 0);
      // Названа година вже минула — значить, ідеться про завтра.
      if (at.getTime() <= now) at.setDate(at.getDate() + 1);
      return at.getTime();
    }
  }

  // «try again in 45 minutes», «in 2 hours».
  const wait = /in\s+(\d{1,3})\s*(second|minute|hour)s?/i.exec(text);
  if (wait) {
    const n = Number(wait[1]);
    const unit = wait[2]!.toLowerCase();
    const ms = unit === "hour" ? n * 3600_000 : unit === "minute" ? n * 60_000 : n * 1000;
    if (ms > 0) return now + ms;
  }

  return null;
}

/**
 * Позначити задачу як таку, що впала через ліміт.
 *
 * Викликається з пайплайну в момент падіння. Сам факт запам'ятовується завжди,
 * навіть коли автопродовження вимкнене: галочку вмикають і після того, як усе
 * стало, і тоді ці задачі мають підхопитись.
 */
export function markLimited(jobId: string, message: string): number {
  const state = jobs.state(jobId) as { limitTries?: number };
  const tries = (state.limitTries ?? 0) + 1;
  const parsed = parseResetAt(message);

  const fallback = WAITS_MIN[Math.min(tries - 1, WAITS_MIN.length - 1)]! * 60_000;
  const retryAt = parsed !== null ? parsed + SLACK_MS : Date.now() + fallback;

  jobs.patchState(jobId, {
    limitedAt: Date.now(),
    limitRetryAt: retryAt,
    limitTries: tries,
    limitMessage: message.slice(0, 400),
  });

  return retryAt;
}

/** Крок пройшов — ліміт більше ні до чого. */
export function clearLimit(jobId: string) {
  const state = jobs.state(jobId) as { limitedAt?: number; limitRetryAt?: number };
  if (state.limitedAt === undefined && state.limitRetryAt === undefined) return;
  jobs.patchState(jobId, {
    limitedAt: undefined,
    limitRetryAt: undefined,
    limitTries: undefined,
    limitMessage: undefined,
  });
}

export type Waiting = {
  id: string;
  title: string;
  /** Коли відео завели. За цим вирішується, кого з тих, хто дочекався, пустити першим. */
  createdAt: number;
  retryAt: number;
  tries: number;
  /** Спроби вичерпано — далі задача сама не піде. */
  exhausted: boolean;
  message: string | null;
};

/** Задачі, які стоять через ліміт, — для інтерфейсу й для самого чергування. */
export function waiting(): Waiting[] {
  const out: Waiting[] = [];

  for (const job of jobs.failed()) {
    const state = jobs.state(job.id) as {
      limitRetryAt?: number;
      limitTries?: number;
      limitMessage?: string;
    };
    if (!state.limitRetryAt) continue;

    out.push({
      id: job.id,
      title: job.title,
      createdAt: job.createdAt,
      retryAt: state.limitRetryAt,
      tries: state.limitTries ?? 1,
      exhausted: (state.limitTries ?? 1) > TRIES_MAX,
      message: state.limitMessage ?? null,
    });
  }

  // Однакова година — не збіг, а норма: ліміт відпускає одразу для всіх, тож
  // у більшості випадків порядок вирішує саме друге правило.
  return out.sort((a, b) => a.retryAt - b.retryAt || a.createdAt - b.createdAt);
}

/**
 * Кому вже пора — і в якому порядку їх піднімати.
 *
 * Година відновлення в усіх тут уже позаду, тож вона каже, КОГО брати до уваги,
 * а не кого пустити першим. Першість дає вік задачі: серед тих, хто дочекався,
 * має піти відео, що стало в чергу раніше, — інакше заведене сьогодні вранці
 * обходить те, яке чекає з учора, і черга перевертається щоразу, коли впреться
 * в ліміт.
 *
 * Сам `retryAt` для цього не годиться: він різниться не за чергою, а за тим,
 * кому скільки разів не пощастило. Задача з трьома невдалими спробами позаду
 * чекає годину там, де новенькій дали п'ятнадцять хвилин, — і без цього
 * сортування саме довге чекання відкидало б її ще далі назад.
 */
function due(now: number): Waiting[] {
  return waiting()
    .filter((w) => w.retryAt <= now && !w.exhausted)
    .sort((a, b) => a.createdAt - b.createdAt);
}

// Вартовий один на процес: задвоєний таймер підіймав другу задачу через
// секунду після першої — на ту саму відеокарту.
const watch = singleton("limits.watch", () => ({
  timer: null as ReturnType<typeof setInterval> | null,
}));

function tick() {
  if (!autoResume()) return;

  const now = Date.now();
  for (const job of due(now)) {
    // Мітку знімаємо ДО постановки в чергу: якщо крок знову впаде на ліміті,
    // `markLimited` поставить нову годину, а стара не має за це чіплятись.
    jobs.patchState(job.id, { limitRetryAt: undefined });
    journal.log(job.id, null, `ліміт мав уже відпустити — пробую далі (спроба ${job.tries})`);
    journal.stateChanged(job.id);
    jobs.enqueue(job.id);
    /*
     * По одній за раз, хоч смуга вже й не одна.
     *
     * Раніше тут стояла перевірка «поки щось іде — не чіпати»: черга була
     * спільна, і підкидати в неї другу задачу справді не було сенсу. Тепер
     * черга сама розкладе підняте по смугах, тож перевірка зникла — але
     * стриманість лишилась. Ліміт відпускає одразу для всіх, і підняти
     * десяток задач одним тиком означало б десяток однакових падінь; за
     * хвилину буде наступний тик, і до того часу вже видно, чи пустило.
     *
     * Порядок при цьому не випадковий: `due` віддає найстаршу першою, тож за
     * кілька тиків задачі стануть у чергу тим самим порядком, у якому їх
     * заводили. Раніше тут бралась перша-ліпша — а нею виявлялась найновіша,
     * бо саме так `listJobs` вертає задачі.
     */
    return;
  }
}

export function watchLimits() {
  if (watch.timer) return;
  watch.timer = setInterval(tick, TICK_MS);
  // Тік не має тримати процес живим сам по собі.
  watch.timer.unref?.();
}
