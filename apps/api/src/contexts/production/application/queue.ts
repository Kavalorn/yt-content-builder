import { LANES, STEP_KEYS, STEP_LANE, type Lane, type StepKey } from "../../../platform/config";
import { closeInterruptedSteps, listJobs, listSteps, setJobStatus } from "../infrastructure/persistence/jobs.repository";
import { publish, publishStateChange } from "./journal";
import { runJob } from "./pipeline/run";
import { Stop } from "./pipeline/types";
import { singleton } from "../../../platform/singleton";

/**
 * Один робочий слот на весь сервер і три черги до нього.
 *
 * СЛОТ ОДИН, бо машина одна. Відеокарта: озвучка тримає 4 ГБ, ACE-Step пікує на
 * 4.6 ГБ, а всього на 3060 Ti їх вісім. Процесор: рендер віддає Remotion усі
 * ядра, мініатюра малюється тією ж відеокартою, розкладка ассетів — це ffmpeg.
 * Будь-які двоє одночасно не роблять роботу швидше, а лише відбирають ресурс
 * одне в одного — тому паралельно не йде НІЧОГО.
 *
 * ЧЕРГИ ТРИ, бо «наступний» — це не завжди «той, хто найдовше чекає». Готове
 * відео, якому лишилась мініатюра на дві хвилини, не має стояти за чужим
 * двогодинним прогоном; відрендерене вигідніше доводити до кінця, ніж починати
 * нове. Порядок смуг (`LANES`) і є цим правилом: `tail`, далі `render`, далі
 * `main`. Задача сама переходить зі смуги в смугу — пройшла кроки `main`, стала
 * в `render`, відрендерилась, стала в `tail`.
 *
 * СЛОТ ЗВІЛЬНЯЄТЬСЯ НА ПАУЗІ. Щойно крок упирається в підтвердження людини або
 * падає, задача виходить із черги, і наступна рушає, не чекаючи, поки хтось
 * підійде до екрана. Це головне, заради чого все написано: раніше одне відео,
 * що спинилось на перегляді сценарію вночі, тримало решту до ранку.
 *
 * ПРІОРИТЕТ У СМУЗІ дворівневий: задача, що вже почалась, стає перед
 * новоствореними. Інакше кожне натискання «продовжити» відкидало б відео в
 * хвіст за тими, кого завели хвилину тому, і почате не доходило б до кінця.
 *
 * «Один» тут — один на ПРОЦЕС, а не на примірник модуля: гаряче перезавантаження
 * дало б другий слот із порожнім «зараз працює», і послідовність, заради якої
 * все це написано, трималась би лише до першої правки коду.
 */

/** `fresh` — задача ще не зробила жодного кроку, тож стоїть за початими. */
type Entry = { id: string; fresh: boolean };

/**
 * Робота, за якою немає задачі.
 *
 * Поки що така одна — пісочниця мініатюр. Вона крутить ту саму відеокарту й ті
 * самі 25 ГБ пам'яті під ваги, що й крок 7, тож поза чергою вона не «швидка
 * дрібниця», а другий претендент на єдину машину: два завантаження ваг
 * одночасно не роблять роботу вдвічі швидше, вони обидва падають.
 *
 * Іде вона ПІСЛЯ всіх смуг задач, і це те саме правило «спершу дороби почате»,
 * за яким усередині смуги початі стоять перед новими. Задача — це відео, яке
 * колись вийде на канал; пісочниця нічого не доводить до кінця, тож і місця
 * попереду відео не заслуговує.
 */
export type Chore = {
  id: string;
  title: string;
  run: (signal: AbortSignal) => Promise<void>;
};

/*
 * Ключ несе версію форми, а не лише назву.
 *
 * Реєстр переживає гаряче перезавантаження — у цьому весь сенс `singleton`, — і
 * коли черга з однієї плоскої зміни стала трьома смугами, під старим ключем
 * лишився старий обʼєкт: новий код звертався до нього як до масивів і падав на
 * першому ж запиті. Форма змінилась — змінюється й ключ.
 *
 * Це не заміна перезапуску: прогін, що вже йде в старому примірнику модуля,
 * лишається там і після зміни ключа. Зміни в самій черзі накочуються рестартом
 * сервера, а не правкою файлу.
 */
const q = singleton("queue.slot.v2", () => ({
  lanes: Object.fromEntries(LANES.map((lane) => [lane, [] as Entry[]])) as Record<Lane, Entry[]>,
  /** Роботи без задачі — після всіх смуг. */
  chores: [] as Chore[],
  current: null as string | null,
  /** Службова робота в слоті, якщо зараз працює саме вона. */
  currentChore: null as string | null,
  choreAbort: null as AbortController | null,
  pumping: false,
  controllers: new Map<string, AbortController>(),
}));

export function currentJob(): string | null {
  return q.current;
}

export const isRunning = (jobId: string): boolean => q.current === jobId;

/** Усі, хто чекає, у тому порядку, у якому їх візьмуть. */
export function queued(): string[] {
  return LANES.flatMap((lane) => q.lanes[lane].map((e) => e.id));
}

/** Задача вже в роботі або чекає своєї черги — другий раз ставити нікуди. */
export const inFlight = (jobId: string): boolean =>
  q.current === jobId || LANES.some((lane) => q.lanes[lane].some((e) => e.id === jobId));

/**
 * Де саме задача в черзі.
 *
 * `place` 0 — працює просто зараз; 1 і далі — скільки задач піде перед нею.
 * Номер НАСКРІЗНИЙ, а не всередині смуги: слот один, тож «третій» означає
 * рівно те, що здається, — попереду ще двоє. Смуга ж каже, ЧОГО задача чекає:
 * рендеру, публікації чи свого місця в загальному конвеєрі.
 */
export type { QueueSlot } from "@ycb/contracts";

export function slotOf(jobId: string): { lane: Lane; place: number } | null {
  if (q.current === jobId) return { lane: laneFor(jobId), place: 0 };

  let ahead = 0;
  for (const lane of LANES) {
    const idx = q.lanes[lane].findIndex((e) => e.id === jobId);
    if (idx >= 0) return { lane, place: ahead + idx + 1 };
    ahead += q.lanes[lane].length;
  }
  return null;
}

/** Перший крок, який ще не зроблено, — за ним і визначається смуга. */
function firstOpenStep(jobId: string) {
  const steps = listSteps(jobId);
  for (const key of STEP_KEYS) {
    const step = steps.find((s) => s.key === key);
    if (!step) continue;
    if (step.status === "done" || step.status === "skipped") continue;
    return key;
  }
  return null;
}

/**
 * У яку смугу задачі зараз.
 *
 * Читається з бази, а не запам'ятовується, бо крок могли скинути ззовні —
 * «домалювати мініатюру» на давно готовому відео має вести просто в `tail`,
 * а не через усю головну чергу.
 */
function laneFor(jobId: string): Lane {
  const key = firstOpenStep(jobId);
  return key ? STEP_LANE[key] : "main";
}

/** Чи задача ще нічого не зробила — від цього залежить її місце в смузі. */
function isFresh(jobId: string): boolean {
  return !listSteps(jobId).some((s) => s.status === "done" || s.status === "skipped");
}

/**
 * Номери зрушили — і не лише в тій смузі, де щось сталося.
 *
 * Номер наскрізний, тож задача, що стала в `render`, змінює місце всім, хто
 * стоїть у `main` за нею. Тому оновлюються всі, хто чекає.
 */
function announce() {
  for (const lane of LANES) {
    for (const entry of q.lanes[lane]) publishStateChange(entry.id);
  }
}

export function enqueue(jobId: string) {
  if (inFlight(jobId)) return;

  const lane = q.lanes[laneFor(jobId)];
  const fresh = isFresh(jobId);

  // Почата задача стає перед новоствореними, але за іншими початими.
  const at = fresh ? -1 : lane.findIndex((e) => e.fresh);
  lane.splice(at < 0 ? lane.length : at, 0, { id: jobId, fresh });

  setJobStatus(jobId, "pending");
  publishStateChange(jobId);
  announce();
  void pump();
}

export function cancel(jobId: string) {
  for (const lane of LANES) {
    const idx = q.lanes[lane].findIndex((e) => e.id === jobId);
    if (idx >= 0) {
      q.lanes[lane].splice(idx, 1);
      announce();
    }
  }

  const controller = q.controllers.get(jobId);
  if (controller) {
    controller.abort(new Stop());
    return;
  }

  setJobStatus(jobId, "cancelled");
  publishStateChange(jobId);
}

/**
 * Обірвати крок, який працює просто зараз.
 *
 * Слот один, тож «зупинити крок» — це той самий обрив прогону, що й зупинка
 * задачі; різниця лише в тому, що причина названа. За нею `runJob` лишить кроку
 * помітку «зупинено вручну» замість того, щоб тихо повернути його в чергу.
 *
 * `false` означає, що обривати не було чого: процесу під кроком уже немає
 * (наприклад, сервер перезапустився, а рядок у базі лишився в `running`).
 * Прибирати такий хвіст — робота маршруту, а не черги: тут немає чого вбивати.
 */
export function stopStep(jobId: string, key: StepKey): boolean {
  const controller = q.controllers.get(jobId);
  if (!controller) return false;

  controller.abort(new Stop(key));
  return true;
}

/**
 * Скільки роботи попереду цієї службової — і чи вона вже в слоті.
 *
 * `place` 0 означає «працює просто зараз», решта — скільки прогонів піде
 * перед нею. Рахуються всі смуги задач: слот один, і номер тут наскрізний
 * рівно так само, як у `slotOf`.
 */
export function choreSlot(id: string): { place: number } | null {
  if (q.currentChore === id) return { place: 0 };

  const idx = q.chores.findIndex((c) => c.id === id);
  if (idx < 0) return null;

  const jobs = LANES.reduce((sum, lane) => sum + q.lanes[lane].length, 0);
  return { place: jobs + idx + 1 + (q.current ? 1 : 0) };
}

export const choreInFlight = (id: string): boolean =>
  q.currentChore === id || q.chores.some((c) => c.id === id);

export function enqueueChore(chore: Chore) {
  if (choreInFlight(chore.id)) return;
  q.chores.push(chore);
  void pump();
}

/**
 * Зняти службову роботу — з черги або з-під роботи.
 *
 * `false` означає, що знімати не було чого: її вже немає ні там, ні там.
 */
export function cancelChore(id: string): boolean {
  const idx = q.chores.findIndex((c) => c.id === id);
  if (idx >= 0) {
    q.chores.splice(idx, 1);
    return true;
  }

  if (q.currentChore === id) {
    q.choreAbort?.abort(new Stop());
    return true;
  }

  return false;
}

/**
 * Наступний за пріоритетом: смуги задач (`tail`, `render`, `main`), а вже
 * потім службові роботи.
 */
function take(): { id: string; lane: Lane } | { chore: Chore } | null {
  for (const lane of LANES) {
    const entry = q.lanes[lane].shift();
    if (entry) return { id: entry.id, lane };
  }

  const chore = q.chores.shift();
  return chore ? { chore } : null;
}

/**
 * Службова робота в слоті.
 *
 * Помилку вона доповідає сама — у пісочниці це стрічка на сторінці, — тому
 * тут її лише не даємо винести насос: черга задач не має спинятись через те,
 * що комусь не намалювалась картинка.
 */
async function runChore(chore: Chore) {
  const controller = new AbortController();
  q.currentChore = chore.id;
  q.choreAbort = controller;
  announce();

  try {
    await chore.run(controller.signal);
  } catch {
    // Мовчки: про свій зрив робота вже сказала там, де на неї дивляться.
  } finally {
    q.currentChore = null;
    q.choreAbort = null;
    announce();
  }
}

async function pump() {
  if (q.pumping) return;
  q.pumping = true;

  try {
    for (;;) {
      const next = take();
      if (!next) break;

      if ("chore" in next) {
        await runChore(next.chore);
        continue;
      }

      const { id: jobId, lane } = next;
      const controller = new AbortController();

      q.current = jobId;
      q.controllers.set(jobId, controller);
      announce();

      let handoff = false;

      try {
        handoff = (await runJob(jobId, controller.signal, lane)) === "handoff";
      } catch (err) {
        // Сюди падає тільки те, чого runJob не спіймав сам — тобто справжня
        // несподіванка. Задача має лишитись у видимому «failed», а не зависнути.
        const message = (err as Error).message ?? String(err);
        publish(jobId, null, `непередбачена помилка: ${message}`, "error");
        setJobStatus(jobId, "failed", message);
        publishStateChange(jobId);
      } finally {
        q.controllers.delete(jobId);
        q.current = null;
      }

      /*
       * Кроки цієї смуги вичерпані — задача переходить у наступну.
       *
       * Це не запуск другої роботи паралельно: слот уже звільнено рядком вище,
       * і задача просто стає в іншу чергу. Оскільки `render` і `tail`
       * пріоритетніші за `main`, наступним колом її ж і візьмуть — тобто
       * почате доводиться до кінця, а не кидається заради нового відео.
       *
       * `enqueue` сам порахує смугу з бази — і сам побачить, якщо крок за цей
       * час скасували, тож окремої перевірки тут не треба.
       */
      if (handoff) enqueue(jobId);
    }
  } finally {
    q.pumping = false;
  }
}

/**
 * Після перезапуску сервера задачі, які були в роботі, лишились у статусі
 * `running` — процесів під ними вже немає. Повертаємо їх у чергу: кроки самі
 * розберуться, що вже зроблено, за артефактами на диску, а `laneFor` — у яку
 * смугу кожну з них ставити.
 *
 * Гаряче перезавантаження — не перезапуск: воно теж заводить сюди, але крок під
 * задачею при цьому живий. Тому те, що вже в роботі, пропускаємо мовчки — і без
 * другого прогону, і без рядка «сервер перезапустився» на кожну правку коду.
 */
export function resumeInterrupted() {
  // Спершу дорахувати те, що вбитий процес не встиг записати, — інакше час
  // перерваного кроку зникне, а лічильник у картці піде з нуля. Крок задачі, що
  // саме зараз у слоті, при цьому не чіпаємо: сюди заходять і з гарячого
  // перезавантаження, де він живий і дорахує себе сам, коли вийде з роботи.
  closeInterruptedSteps(q.current ? [q.current] : []);

  for (const job of listJobs()) {
    if (job.status !== "running" && job.status !== "pending") continue;
    if (inFlight(job.id)) continue;
    publish(job.id, null, "сервер перезапустився — продовжую з першого незавершеного кроку");
    enqueue(job.id);
  }
}
