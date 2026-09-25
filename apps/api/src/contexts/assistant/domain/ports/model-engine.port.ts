import type { Profile } from "@ycb/contracts";

/**
 * Чим саме кличеться модель.
 *
 * Дві реалізації й одна різниця між ними: Claude ходить по підписці через
 * власний CLI, решта — через pi. Усе, що вище цього порту, про це не знає:
 * крок каже, що йому потрібно, і отримує відповідь однакової форми.
 *
 * Порт з'явився не заради симетрії. Після нього живий знімок виклику, книга
 * витрат і журнал задачі лишились тими самими для обох рушіїв — а це якраз те,
 * заради чого все й робилось: міняти модель, не міняючи конвеєр.
 */

export type EngineId = "cli" | "pi";

/** Результат інструмента: вдався чи ні — і що він повернув моделі (обрізано). */
export type ToolOutcome = { ok: boolean; text: string };

/** Скільки тексту результату передавати нагору: для причини відмови досить. */
export const OUTCOME_CHARS = 600;

/** Набір інструментів, який отримує модель. Вибирає його місце виклику. */
export type ToolKit =
  /** Нічого: усе потрібне вже в промпті. */
  | "none"
  /** Тільки читання — подивитись на файли й кадри. */
  | "read-only"
  /** Повний: читати, писати, правити, запускати. */
  | "coding";

export type ModelUsage = {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
};

/**
 * Знімок виклику, що триває.
 *
 * Оновлюється не частіше ніж двічі на секунду й показується у вкладці задачі.
 * Тексту міркувань тут немає навмисно — лише стан і лічильники.
 */
export type LiveSnapshot = {
  model: string | null;
  phase: "starting" | "thinking" | "writing" | "tool";
  tool: string | null;
  turns: number;
  /**
   * Коли від моделі востаннє щось прийшло.
   *
   * Фаза каже «думає», але не каже, чи вона справді думає. Провайдери, які
   * шифрують міркування, не шлють жодного значущого байта, і лічильники
   * стоять — на екрані це не відрізнити від зависання. Тут час, а час іде
   * завжди: якщо він росте, рух припинився.
   */
  movedAt: number;
  usage: ModelUsage & { thinking: number };
};

export type CallSpec = {
  prompt: string;
  /** Робоча тека: і для інструментів, і для відносних шляхів у промпті. */
  cwd: string;
  tools: ToolKit;
  /** Чи давати інструмент читання сторінок. */
  web?: boolean;
  /**
   * `false` — відповідати без розширених міркувань, хоч би що каже глибина.
   *
   * Для роботи на п'ять рядків міркування — лише очікування: Haiku на переказі
   * статті думав сім тисяч токенів і хвилину, а без цього відповідає за секунди.
   */
  thinking?: boolean;
  /** Додаткові теки, потрібні поза `cwd`. */
  addDirs?: string[];
  /** Ідентифікатор стрічки розмови — щоб її можна було потім відкрити. */
  sessionId?: string;
  appendSystemPrompt?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Що модель сказала вголос — окремою реплікою, а не потоком дельт. */
  onText?: (text: string) => void;
  /** Виклики інструментів: видно, чим саме вона зараз зайнята. */
  onTool?: (name: string, input: unknown) => void;
  /**
   * Чим виклик інструмента закінчився.
   *
   * Сам виклик ще не каже, що сторінку прочитано: вона могла відповісти 404
   * або віддати порожню оболонку, яку малює JavaScript. Хто рахує прочитане,
   * мусить дивитись сюди, а не на `onTool`.
   */
  onToolResult?: (name: string, input: unknown, result: ToolOutcome) => void;
  onLive?: (live: LiveSnapshot) => void;
  /**
   * Провайдер відмовив, чекаємо й пробуємо ще.
   *
   * Крок, який мовчки спить десять хвилин, виглядає як завислий. Тому кожна
   * пауза йде в журнал задачі — разом із причиною й номером спроби.
   */
  onRetry?: (attempt: number, maxRetries: number, delayMs: number, error: string) => void;
};

export type ModelResult = {
  result: string;
  costUsd: number;
  durationMs: number;
  sessionId: string | null;
  numTurns: number;
  usage: ModelUsage;
  /** Модель, яка насправді відповіла: псевдонім розгортається у версію. */
  model: string | null;
};

export interface ModelEngine {
  readonly id: EngineId;
  run(profile: Profile, spec: CallSpec): Promise<ModelResult>;
}
