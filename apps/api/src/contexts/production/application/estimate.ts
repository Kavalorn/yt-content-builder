import { STEP_KEYS, type StepKey } from "../../../platform/config";
import { legacyDb as db } from "../../../platform/database/connection";
import type { Job, JobState, MusicMode } from "../infrastructure/persistence/jobs.repository";

/**
 * Скільки це триватиме — з власних минулих прогонів.
 *
 * Конвеєр іде годинами, і єдине питання, на яке людині треба відповісти перед
 * запуском, — коли він скінчиться. Число з голови тут не годиться: озвучка
 * двадцятихвилинного відео триває вісімдесят хвилин, а хвилинного — чотири, і
 * різниця не в кроці, а в довжині відео.
 *
 * Тому міряємо не «скільки триває крок», а СКІЛЬКИ ТРИВАЄ ХВИЛИНА ВІДЕО на
 * цьому кроці, і множимо на довжину тієї задачі, про яку питають. Майже все в
 * цьому конвеєрі лінійне за довжиною: озвучка — по секунді звуку, рендер — по
 * кадру, сцени — по акту.
 *
 * Медіана, а не середнє. Вибірка — десяток прогонів, і одного перерваного
 * досить, щоб середнє поїхало вдвічі; до того ж у старих рядках час роботи
 * дорахований із міток і в кроках із підтвердженням містить ще й людину.
 */

/** Скільки останніх прогонів беремо на крок. */
const WINDOW = 10;

export type StepStat = {
  key: StepKey;
  /** На скількох прогонах побудовано число. */
  runs: number;
  /** Медіана часу роботи, секунд. */
  medianSec: number | null;
  minSec: number | null;
  maxSec: number | null;
  /** Секунд роботи на хвилину готового відео. `null` — крок не масштабується. */
  perMinute: number | null;
  /** Прогноз для конкретної задачі, секунд. */
  estimateSec: number | null;
};

export type Estimate = {
  steps: StepStat[];
  /** Прогноз на весь прогін. `null` — ще немає з чого рахувати. */
  totalSec: number | null;
  /** Скільки лишилось: тільки кроки, які ще не зроблені. */
  leftSec: number | null;
};

type Sample = {
  sec: number;
  /** Секунд готового відео в тому прогоні — те, за чим крок масштабується. */
  videoSec: number;
  musicMode: MusicMode;
};

/**
 * Що саме визначає час кроку.
 *
 * `scales: false` там, де довжина відео ні до чого: мініатюру малюють один раз
 * незалежно від того, тригодинне воно чи трихвилинне, а вибір готового треку —
 * це копіювання файлу.
 */
const SCALES: Record<StepKey, boolean> = {
  script: true,
  voice: true,
  // Генерація треку йде під довжину озвучки; вибір готового — ні. Розрізняє їх
  // не цей прапорець, а фільтр вибірки нижче: режими не можна змішувати.
  music: true,
  assets: true,
  scenes: true,
  render: true,
  thumb: false,
  publish: true,
};

const median = (values: number[]): number | null => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};

/**
 * Прогони кожного кроку — від свіжих до старих.
 *
 * Довжина відео береться з фактичної озвучки, а якщо її ще немає — з цілі
 * задачі. Ціль і факт розходяться відсотків на п'ять, і на прогноз це не
 * впливає, а от чекати на завершену озвучку заради статистики немає сенсу.
 */
function samples(): Map<StepKey, Sample[]> {
  const rows = db
    .query<
      {
        key: string;
        worked_ms: number;
        target_sec: number;
        music_mode: MusicMode;
        state_json: string;
      },
      []
    >(
      `SELECT s.key, s.worked_ms, j.target_sec, j.music_mode, j.state_json
         FROM job_steps s
         JOIN jobs j ON j.id = s.job_id
        WHERE s.worked_ms > 0
        ORDER BY s.finished_at DESC, s.started_at DESC`,
    )
    .all();

  const out = new Map<StepKey, Sample[]>();

  for (const row of rows) {
    const key = row.key as StepKey;
    if (!STEP_KEYS.includes(key)) continue;

    const bucket = out.get(key) ?? [];
    if (bucket.length >= WINDOW) continue;

    let videoSec = row.target_sec;
    try {
      const state = JSON.parse(row.state_json) as JobState;
      if (state.voiceSec) videoSec = state.voiceSec;
    } catch {
      /* биті дані не привід валити статистику */
    }

    bucket.push({ sec: row.worked_ms / 1000, videoSec, musicMode: row.music_mode });
    out.set(key, bucket);
  }

  return out;
}

export type Target = {
  /** Довжина відео, секунд: факт озвучки, якщо він є, інакше ціль. */
  videoSec: number;
  musicMode: MusicMode;
  /** Кроки, які вже позаду, — вони не входять у «лишилось». */
  done?: Set<StepKey>;
};

export function estimate(target: Target): Estimate {
  const all = samples();
  const minutes = Math.max(target.videoSec, 1) / 60;

  const steps = STEP_KEYS.map<StepStat>((key) => {
    let sample = all.get(key) ?? [];

    // Режими музики міряють різні речі — генерацію й копіювання файлу. Якщо
    // прогонів у потрібному режимі немає, чесніше не знати, ніж підставити чуже.
    if (key === "music") {
      const same = sample.filter((s) => s.musicMode === target.musicMode);
      sample = same;
    }

    const seconds = sample.map((s) => s.sec);
    const perMinute = SCALES[key]
      ? median(sample.filter((s) => s.videoSec > 0).map((s) => s.sec / (s.videoSec / 60)))
      : null;

    const medianSec = median(seconds);
    const estimateSec =
      perMinute !== null ? perMinute * minutes : medianSec;

    return {
      key,
      runs: sample.length,
      medianSec: medianSec === null ? null : Math.round(medianSec),
      minSec: seconds.length ? Math.round(Math.min(...seconds)) : null,
      maxSec: seconds.length ? Math.round(Math.max(...seconds)) : null,
      perMinute: perMinute === null ? null : Math.round(perMinute),
      estimateSec: estimateSec === null ? null : Math.round(estimateSec),
    };
  });

  const known = steps.filter((s) => s.estimateSec !== null);
  const total = known.reduce((sum, s) => sum + s.estimateSec!, 0);
  const left = known
    .filter((s) => !target.done?.has(s.key))
    .reduce((sum, s) => sum + s.estimateSec!, 0);

  return {
    steps,
    totalSec: known.length ? Math.round(total) : null,
    leftSec: known.length ? Math.round(left) : null,
  };
}

/** Прогноз для конкретної задачі: довжина й режим музики беруться з неї самої. */
export function estimateJob(
  job: Job,
  state: JobState,
  done: Set<StepKey>,
): Estimate {
  return estimate({
    videoSec: state.voiceSec ?? job.target_sec,
    musicMode: job.music_mode,
    done,
  });
}
