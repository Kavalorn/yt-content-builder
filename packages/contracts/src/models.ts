/**
 * Провайдери й каталог моделей — спільні для сервера й інтерфейсу.
 *
 * Модель у цьому конвеєрі перестала бути одним словом із трьох. Claude ходить
 * по підписці через CLI, решта — через pi, і вибір тепер робиться на кожен вид
 * виклику окремо. Щоб панель і сервер розуміли цей вибір однаково, словник
 * лежить тут, а не в двох місцях із припискою «має збігатися».
 */

export type ProviderId = "anthropic" | "openrouter" | "groq";

export const PROVIDER_IDS: ProviderId[] = ["anthropic", "openrouter", "groq"];

export const PROVIDER_TITLES: Record<ProviderId, string> = {
  anthropic: "Claude (підписка)",
  openrouter: "OpenRouter",
  groq: "Groq",
};

/**
 * Що вимагає від моделі конкретний вид виклику.
 *
 * Оголошує це місце виклику, а не людина: крок сцен пише файли й ганяє збірку,
 * крок мініатюри дивиться на кадри, а картка публікації — це чистий текст.
 * Модель, яка потрібного не вміє, у списку для цієї задачі буде показана
 * недоступною з причиною — замість того щоб мовчки зробити гірше.
 */
export type Ability = "text" | "vision" | "agent";

export const ABILITY_TITLES: Record<Ability, string> = {
  text: "текст",
  vision: "картинки",
  agent: "інструменти",
};

/** Що це за модель: сила, призначення, ціна за мільйон токенів і що вміє. */
export type ModelInfo = {
  provider: ProviderId;
  /** Ідентифікатор, яким модель називає її провайдер. */
  id: string;
  title: string;
  /** Сила 1–3 у каталозі Claude; 0 — невідома, як у всіх чужих. */
  power: number;
  rank: string;
  purpose: string;
  price: { input: number; output: number; cacheRead: number };
  /** Вікно контексту, тисяч токенів. */
  contextK: number;
  /** Безкоштовна: ціна нульова з обох боків. */
  free: boolean;
  /**
   * Спитати людину, перш ніж ставити.
   *
   * Не те саме, що «платна». Claude іде по підписці, вона вже оплачена; у Groq
   * безкоштовний тариф, якого в каталозі не видно, і про це є рішення. Питаємо
   * лише там, де вибір справді відкриває рахунок, — на платних моделях
   * OpenRouter і на моделях Claude поза підпискою (`credits`).
   */
  confirm: boolean;
  /** Приймає картинки на вхід. */
  vision: boolean;
  reasoning: boolean;
  /**
   * Вміє викликати інструменти.
   *
   * Не про силу моделі, а про сам протокол: у каталозі OpenRouter є моделі, які
   * взагалі не приймають поля `tools` — класифікатори, генератори музики. Крок
   * сцен на такій не впаде відразу, він просто ніколи нічого не напише.
   */
  tools: boolean;
  /**
   * У що псевдонім розгортається зараз — словами самого Claude Code:
   * `opus` → `claude-opus-5-5`. Немає поля — CLI про це не казав (вбудований
   * список) або модель і так названа повним id.
   */
  resolved?: string;
  /**
   * Глибини міркування, які модель приймає.
   *
   * Немає поля — модель про них не каже, і вибір іде з повного списку.
   * Порожній список — глибини в неї немає зовсім: так Claude Code описує Haiku.
   */
  efforts?: string[];
  /**
   * Модель Claude поза підпискою: виклики списуються з usage credits — окремих
   * грошей понад місячну плату. Така модель, як і платна в OpenRouter, ставиться
   * лише з підтвердженням.
   */
  credits?: boolean;
  /**
   * Чому модель зараз не взяти — словами. Немає поля — можна.
   *
   * Так виглядає модель, яка вже вийшла, але цьому Claude Code ще невідома:
   * «потрібен Claude Code 2.1.280+». Показується в списку, а не ховається —
   * інакше про нову модель можна було б і не дізнатись.
   */
  unavailable?: string;
};

/**
 * Що відомо про моделі підписки Claude.
 *
 * Список моделей питаємо в самого Claude Code — тим самим рукостисканням, яким
 * його меню `/model` дізнається, що доступно акаунту. Тут — стан цього
 * звіряння: коли, з якою версією CLI, чого бракує й що з оновленням.
 */
export type ClaudeCatalogState = {
  /** Версія Claude Code; `null` — CLI ще не відповідав. */
  version: string | null;
  /** Тариф акаунта словами CLI: «Claude Pro». */
  plan: string | null;
  /** Коли список востаннє звірено з CLI; `null` — ще жодного разу, і показано вбудований. */
  checkedAt: number | null;
  /** Остання невдала перевірка — словами; `null` — остання вдалась. */
  error: string | null;
  /** Скільки моделей підписки можна брати зараз. */
  models: number;
  /** Моделі, які вже вийшли, але зараз недоступні, — з причиною. */
  waiting: { title: string; reason: string }[];
  /** Оновлювати Claude Code самостійно, коли він відстає від вийшлих моделей. */
  autoUpdate: boolean;
  checking: boolean;
  updating: boolean;
  /** Чим скінчилось останнє оновлення Claude Code. */
  lastUpdate: { at: number; ok: boolean; note: string } | null;
};

/**
 * Вхід Claude Code в акаунт підписки — з вебу, без термінала.
 *
 * `starting` — CLI ще не дав посилання; `waiting` — посилання є, чекаємо
 * код зі сторінки входу або колбек браузера на цій машині; `checking` — код
 * у CLI, він міняє його на токен.
 */
export type ClaudeLoginState = {
  phase: "idle" | "starting" | "waiting" | "checking" | "done" | "failed";
  /** Сторінка входу Anthropic; є з фази `waiting`. */
  url: string | null;
  /** Чим скінчилась остання спроба — словами CLI. */
  note: string | null;
  /** Останній виклик Claude впав на вході — словами CLI; `null` — після нього були вдалі. */
  problem: string | null;
};

const CLAUDE_SIGNED_OUT =
  /failed to authenticate|oauth (?:session|token)\b.*\b(?:expired|revoked)|please run \/login|claude auth login|not logged in/i;

/** Помилку лагодить лише новий вхід у Claude: OAuth протермінувався чи акаунт вийшов. */
export function claudeSignedOut(text: string): boolean {
  return CLAUDE_SIGNED_OUT.test(text);
}

/** Чи готовий провайдер до роботи — і якщо ні, то чого бракує. */
export type ProviderState = {
  id: ProviderId;
  title: string;
  ready: boolean;
  note: string | null;
  /**
   * Ключ у вигляді, придатному для показу: початок і хвіст.
   *
   * `null` — ключа немає. Цілого ключа назовні не буває ніколи: за хвостом
   * видно, той самий він чи вже інший, а для підбору цього замало.
   */
  key: string | null;
  /**
   * Ключ приїхав зі змінної оточення, а не з файлу.
   *
   * Тоді панель його не чіпає: те, що покладено в оточення, правиться там же,
   * і тихо перекрити його записом у файл означало б показувати одне, а
   * використовувати інше.
   */
  fromEnv: boolean;
  /** Чи можна взагалі заводити ключ. Для підписки Claude — ні. */
  needsKey: boolean;
};

/** Модель і глибина міркування для одного виду виклику. */
export type Profile = {
  provider: ProviderId;
  model: string;
  effort: string | null;
  /** Задача перекрила типове значення з конфігу. */
  overridden: boolean;
};

/**
 * Чи годиться модель для такого виду виклику.
 *
 * Повертає причину відмови словами, а не `false`: сервер вставляє її в текст
 * помилки, панель — у рядок замість ціни. Правило одне на обидві сторони
 * навмисно — розбіжність тут означала б «панель показує вибір, якого сервер не
 * приймає», і побачити її можна було б лише клацнувши.
 */
export function modelFits(model: ModelInfo, ability: Ability): string | null {
  if (model.unavailable) return model.unavailable;
  if (ability === "vision" && !model.vision) return "не приймає картинки";
  if (ability === "agent" && !model.tools) return "не вміє інструментів";
  if (ability === "agent" && model.contextK > 0 && model.contextK < 64) {
    return "замале вікно контексту для роботи з файлами";
  }
  return null;
}

/** Вікно ліміту підписки Claude на панелі: частка, коли скинеться, чи вже скинулось. */
export type UsageWindowView = {
  /** 0…1. */
  utilization: number;
  /** Мілісекунди Unix. */
  resetsAt: number;
  /** Час скидання минув після останнього знімка — вікно вже порожнє. */
  reset: boolean;
};

/**
 * Приладова панель: баланс OpenRouter і ліміти підписки Claude.
 *
 * Ліміти Claude — останнє, що Claude Code повідомив у `rate_limit_event`
 * після відповіді моделі; окремого безкоштовного запиту про них у CLI немає.
 */
/**
 * Запити до безкоштовних моделей OpenRouter (`:free`) за сьогодні — лічильник
 * самого OpenRouter. Ліміт — 50 на добу, а з поповненням від $10 — 1000.
 */
export type FreeRequests = { used: number; limit: number };

export type UsagePanel = {
  /** `null` — ключа OpenRouter немає. */
  openrouter:
    | {
        balance: number;
        credits: number;
        today: number | null;
        /** `null` — OpenRouter лічильника не назвав. */
        free: FreeRequests | null;
      }
    | { error: string }
    | null;
  claude: {
    /** «Claude Pro» — з останньої звірки з Claude Code. */
    plan: string | null;
    /** `allowed`, `allowed_warning`, `rejected`. */
    status: string | null;
    fiveHour: UsageWindowView | null;
    sevenDay: UsageWindowView | null;
    /** Коли прийшов знімок; `null` — ще жодного виклику Claude. */
    observedAt: number | null;
    /** `2026-10-24` — вписано людиною: Claude Code дати не повідомляє. */
    subscriptionEnds: string | null;
    refreshing: boolean;
  };
};
