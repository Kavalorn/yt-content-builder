/**
 * Пісочниця «Покращення голосу»: локальні моделі speech enhancement, через які
 * проганяють свій запис із мікрофона чи готову озвучку Qwen3-TTS.
 */

/** Модель пісочниці й чи її можна запускати на цій машині. */
export type EnhanceModel = {
  id: string;
  label: string;
  /** Що модель робить — для ⓘ. */
  kind: string;
  license: string;
  /** Частота, з якою модель віддає звук. */
  outRate: number;
  link: string;
  /** Чому вона в списку — для ⓘ. */
  note: string;
  /** Код моделі на місці; без нього прогін неможливий. */
  code: boolean;
  /** Ваги вже скачано; ні — перший прогін докачає їх сам. */
  weights: boolean;
  /** Скільки важать ваги, мегабайти. */
  weightsMb: number;
};

export type EnhanceSourceKind = "upload" | "record" | "tts";

/** Звук, який можна прогнати через модель. */
export type EnhanceSource = {
  path: string;
  label: string;
  kind: EnhanceSourceKind;
  durationSec: number | null;
  createdAt: number;
};

/** Один прогін: вирізаний фрагмент джерела й те, що з нього зробила модель. */
export type EnhanceRun = {
  id: string;
  model: string;
  source: { path: string; label: string; kind: EnhanceSourceKind };
  /** Фрагмент джерела, секунди; `to: null` — до кінця. */
  from: number;
  to: number | null;
  /** Фрагмент як він був — ним порівнюють. */
  original: string;
  enhanced: string;
  /** Результат моделі з вирівняною гучністю; немає — прогін без вирівнювання. */
  leveled?: string | null;
  /** Версія вирівнювання, якою його зроблено; сервер віддає лише чинну. */
  levelV?: number;
  /** «Студія» — вирівняний результат після мастерингу; немає — його ще не робили. */
  studio?: string | null;
  /** Відбиток налаштувань мастерингу, якими зроблено «студію». */
  studioKey?: string | null;
  /**
   * Загальна гучність кожного файлу, LUFS. Порівняння грає всі на однаковій
   * гучності — інакше голосніший здавався б кращим лише тому, що голосніший.
   */
  lufs?: { original: number | null; enhanced: number | null; leveled: number | null; studio?: number | null } | null;
  durationSec: number;
  srIn: number;
  srOut: number;
  /** Скільки модель рахувала, секунди. */
  seconds: number;
  createdAt: number;
};

/** Стан єдиного прогону на сервері — за ним стежать опитуванням. */
export type EnhanceLab = {
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  progress: { done: number; total: number; etaSec?: number; message?: string } | null;
  log: { ts: number; level: string; message: string }[];
  error: string | null;
  model: string | null;
  source: string | null;
  /** Фрагмент поточного (чи останнього) прогону — щоб рядок результатів знав, що це про нього. */
  from: number | null;
  to: number | null;
  /** Чим закінчився останній прогін. */
  result: EnhanceRun | null;
};

export type EnhanceStartInput = {
  model: string;
  source: string;
  from?: number;
  to?: number | null;
  /** Після моделі вирівняти гучність. */
  level?: boolean;
};
