import type { Pulse, PulseJob } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { STEP_SHORT } from "@/entities/step";

/**
 * Увесь сервер одним рядком.
 *
 * З цього рядка живуть два місця: значок у шапці й заголовок вкладки. Обидва
 * мають казати одне й те саме — інакше вкладка обіцяє одне, а екран показує
 * інше, — тож звідення робиться один раз тут, а не двічі у верстці.
 *
 * Порядок важливості жорсткий: робота, потім людина, потім тиша. Задача, що
 * спинилась на підтвердженні, поки щось рендериться, — не привід гасити
 * лічильник: машина зайнята, і саме це відповідає на питання «чи можна зараз
 * відійти».
 */

export type PulseTone = "run" | "you" | "idle";

export type Headline = {
  tone: PulseTone;
  /** Що робиться — коротким іменем кроку: «Рендер», а не «працює». */
  label: string;
  /**
   * Уточнення до підпису, якщо саме слово його не дає.
   *
   * «Чекає вас» без назви кроку — половина відповіді: підтвердити мініатюру й
   * подивитись рендер — різна робота й різні п'ять хвилин.
   */
  note: string | null;
  /** Скільки воно вже йде; `null` — не йде нічого. */
  ranMs: number | null;
  /** Скільки такий крок зазвичай триває. */
  expectedSec: number | null;
  /** Частка пройденого, 0..1; `null` — прогнозу немає, смужку малювати нічим. */
  progress: number | null;
  /** Крок переріс власну медіану — прогноз перестав бути обіцянкою. */
  over: boolean;
  /** Скільки задач стоїть за тією, що працює. */
  waiting: number;
  /** Скільки спинилось на людині. */
  blocked: number;
  /** Коли черга спорожніє. */
  etaAt: number | null;
  /** Скільки роботи в черзі разом. */
  totalLeftSec: number | null;
};

/**
 * Скільки крок працює просто зараз.
 *
 * Мітка приходить із сервера, а секунди додає вкладка: між двома відповідями
 * дві секунди, і без власного годинника лічильник ішов би стрибками. До відліку
 * від мітки додаються минулі заходи того ж кроку — перезапуск сервера не має
 * скидати час у нуль.
 */
export function ranMs(job: PulseJob | null, now: number): number | null {
  const step = job?.step;
  if (!step) return null;
  return step.startedAt ? step.workedMs + Math.max(0, now - step.startedAt) : step.ranMs;
}

export function headline(pulse: Pulse | undefined, now: number): Headline {
  const idle: Headline = {
    tone: "idle",
    label: "вільно",
    note: null,
    ranMs: null,
    expectedSec: null,
    progress: null,
    over: false,
    waiting: 0,
    blocked: 0,
    etaAt: null,
    totalLeftSec: null,
  };

  if (!pulse) return idle;

  const waiting = pulse.queue.length;
  const blocked = pulse.blocked.length;
  const rest = {
    waiting,
    blocked,
    etaAt: pulse.etaAt,
    totalLeftSec: pulse.totalLeftSec,
  };

  const run = pulse.running;
  if (run?.step) {
    const ran = ranMs(run, now) ?? 0;
    const expectedSec = run.step.expectedSec;

    return {
      ...rest,
      tone: "run",
      label: STEP_SHORT[run.step.key],
      note: null,
      ranMs: ran,
      expectedSec,
      // Понад сто відсотків смужка не малює: далі вона однаково повна, а от
      // колір міняється — це чесніше, ніж дорисовувати те, чого не знаємо.
      progress: expectedSec ? Math.min(1, ran / (expectedSec * 1000)) : null,
      over: expectedSec !== null && ran > expectedSec * 1000 * 1.5,
    };
  }

  // Нічого не працює, але хтось чекає підтвердження — конвеєр стоїть на нас.
  const first = pulse.blocked[0];
  if (first) {
    return {
      ...rest,
      tone: "you",
      label: "чекає вас",
      note: first.step ? STEP_SHORT[first.step.key] : null,
      ranMs: null,
      expectedSec: null,
      progress: null,
      over: false,
    };
  }

  // Слот зайнятий, а кроку під ним не видно: задача щойно взялась або всі її
  // кроки закрито й вона ось-ось піде зі слоту. Мовчати не можна — машина не
  // вільна.
  const busy = pulse.running !== null;
  if (busy || waiting > 0) {
    return {
      ...rest,
      tone: "run",
      label: busy ? "працює" : "у черзі",
      note: null,
      ranMs: null,
      expectedSec: null,
      progress: null,
      over: false,
    };
  }

  return { ...idle, ...rest };
}

/**
 * Заголовок вкладки.
 *
 * Хром обрізає заголовок на десятку символів, тож попереду стоїть те, заради
 * чого на вкладку й дивляться: що робиться і скільки вже йде. Назва застосунку
 * — в хвості: коли вкладка одна, її й так видно, а коли їх двадцять, від назви
 * все одно лишиться три літери.
 *
 * Значок на початку читається швидше за слово: `▶` — машина зайнята, `⏸` —
 * стоїть і чекає людину.
 */
export function tabTitle(h: Headline): string {
  const app = "yt·content·builder";
  const tail = h.waiting > 0 ? ` +${h.waiting}` : "";

  if (h.tone === "run" && h.ranMs !== null) {
    const expected = h.expectedSec === null ? "" : ` / ~${fmt.span(h.expectedSec)}`;
    return `▶ ${h.label} ${fmt.stopwatch(h.ranMs)}${expected}${tail} — ${app}`;
  }

  if (h.tone === "run") return `▶ ${h.label}${tail} — ${app}`;
  if (h.tone === "you") return `⏸ ${h.label}${h.note ? `: ${h.note}` : ""} — ${app}`;

  return app;
}

/** `о 14:32`, а на завтрашній прогноз — з датою: різниця в добу має бути видно. */
export function etaLabel(ts: number, now: number): string {
  const same = new Date(ts).toDateString() === new Date(now).toDateString();
  return same ? `о ${fmt.hhmm(ts)}` : fmt.stamp(ts);
}
