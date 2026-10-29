import type { YouTubeChannel } from "./wire";

/**
 * Аналітика власного каналу.
 *
 * Чисел два джерела, і різняться вони не глибиною, а природою. Лічильники
 * Data API — перегляди, лайки, підписники — свіжі, але лише «скільки зараз»:
 * учорашнього числа YouTube не віддає, тож історію з них ми складаємо самі,
 * щоденними знімками. YouTube Analytics — час перегляду, утримання, джерела,
 * аудиторія — з історією від першого дня каналу, але відстає від сьогодні на
 * два-три дні. Екран показує обидва, і кожне число підписане тим, звідки воно.
 */

/**
 * Проміжок, за який рахуються числа.
 *
 * Дні, а не дати: «останні 28 днів» — так на канал дивиться й сам YouTube
 * Studio, і лише проміжки однакової довжини чесно порівнюються між собою.
 * `all` — увесь час каналу.
 */
export const ANALYTICS_PERIODS = ["7", "28", "90", "365", "all"] as const;
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];

/**
 * Підсумки за проміжок — каналу чи одного відео.
 *
 * `null` — числа немає зовсім, а не нуль. Покази, наприклад, приходять окремим
 * звітом, і за дні до його підключення їх просто не існує: нуль на їхньому
 * місці був би неправдою, схожою на провал.
 */
export type AnalyticsTotals = {
  views: number;
  /** Хвилини перегляду. */
  minutes: number;
  /** Середня тривалість перегляду, секунди. `null` — переглядів не було. */
  avgViewSec: number | null;
  /** Яку частку відео в середньому дивляться, 0…1. */
  avgViewPct: number | null;
  subsGained: number;
  subsLost: number;
  likes: number;
  comments: number;
  shares: number;
  /** Покази мініатюри. `null` — звіту про покази за цей проміжок немає. */
  impressions: number | null;
  /** Частка показів, після яких відео відкрили, 0…1. */
  ctr: number | null;
  /**
   * Скільки днів проміжку покриває звіт про покази. Менше за довжину
   * проміжку — покази пораховані не за весь його час, і рівняти їх із
   * попереднім проміжком не можна.
   */
  reachDays: number;
  /**
   * Орієнтовний дохід, долари — те, що лишається каналу після частки YouTube.
   * `null` — звітів про дохід за цей проміжок немає: канал не в Партнерській
   * програмі або згода без грошового скоупу. Нуль — монетизація є, грошей не було.
   */
  revenue: number | null;
  /** З нього — від реклами. */
  adRevenue: number | null;
  /** З нього — від YouTube Premium. */
  premiumRevenue: number | null;
  /** Дохід на тисячу переглядів — RPM, як у Studio. */
  rpm: number | null;
  /** Валовий дохід реклами на тисячу монетизованих відтворень — «CPM за відтвореннями» Studio. */
  playbackCpm: number | null;
  /** Відтворення, на яких показали хоч одну рекламу. */
  monetizedPlaybacks: number | null;
  /** Скільки днів проміжку покривають звіти про дохід — як `reachDays` для показів. */
  revenueDays: number;
};

/** Крок ряду: день чи місяць. */
export type AnalyticsBucket = "day" | "month";

/** Один день ряду. Дні без переглядів — нулі: день минув, просто нічого не сталось. */
export type AnalyticsPoint = {
  /** `YYYY-MM-DD` — день так, як його рахує YouTube (за тихоокеанським часом). */
  day: string;
  views: number;
  minutes: number;
  avgViewSec: number | null;
  avgViewPct: number | null;
  subsGained: number;
  subsLost: number;
  impressions: number | null;
  ctr: number | null;
  /** Орієнтовний дохід, долари. `null` — день поза звітами про дохід. */
  revenue: number | null;
};

/** Проміжок, який реально взято: кінець — останній день, за який у Google вже є числа. */
export type AnalyticsRange = {
  period: AnalyticsPeriod;
  from: string;
  to: string;
  days: number;
  /** Попередній проміжок тієї ж довжини. `null` — для «увесь час» порівнювати нема з чим. */
  prev: { from: string; to: string } | null;
};

/**
 * Чи є в нас аналітика каналу.
 *
 * `consent` — згода каналу видана до того, як аналітику почали питати: треба
 * перепідключити. `api` — у проєкті Google Cloud вимкнено потрібний API, і
 * Google сам каже, де його ввімкнути. `waiting` — доступ є, історію ще не
 * забирали. `error` — остання спроба не вдалась; видно те, що було до неї.
 */
export type AnalyticsAccess = "ok" | "waiting" | "consent" | "api" | "off" | "error";

export type AnalyticsDeep = {
  state: AnalyticsAccess;
  /** Пояснення словами — чому порожньо або чому числа не свіжіють. */
  note: string | null;
  /** Де ввімкнути API. Посилання дає сам Google у відмові — з номером потрібного проєкту. */
  enableUrl: string | null;
  running: boolean;
  /** Що саме зараз забирається — перше завантаження триває до хвилини. */
  progress: string | null;
  /** Коли забрано востаннє. */
  at: number | null;
  /** Останній день, за який у Google уже є числа. */
  through: string | null;
  /** Найдавніший день історії. */
  since: string | null;
  /**
   * Покази й CTR — окремий звіт, у нього своя доля.
   *
   * Google готує його раз на добу, перші дні — через дві доби після
   * підключення, і назад дає лише тридцять днів. Тому стан тут окремий:
   * «ще не готово» не означає «щось зламалось».
   */
  reach: {
    state: "ok" | "waiting" | "api" | "consent" | "off" | "error";
    note: string | null;
    enableUrl: string | null;
    /** Коли чекати перших чисел, якщо ще чекаємо. */
    expectedAt: number | null;
    since: string | null;
    through: string | null;
  };
  /**
   * Дохід — теж окремою долею: його питають грошовим скоупом, і Google віддає
   * його лише каналам Партнерської програми. `partner` — канал не в ній (або
   * Google ще не бачить монетизації), `consent` — згода без грошового скоупу.
   */
  revenue: {
    state: "ok" | "waiting" | "consent" | "partner" | "off" | "error";
    note: string | null;
    since: string | null;
    through: string | null;
  };
};

/**
 * Відео каналу з усім, що про нього відомо.
 *
 * Похідні — темп, відрив, старт — рахуються на сервері: правило «що вважати
 * вдалим відео» має бути одне, і повторене в браузері воно одного дня
 * розійшлося б із тим, за яким сортується список.
 */
export type AnalyticsVideo = {
  id: string;
  title: string;
  thumb: string | null;
  publishedAt: number;
  durationSec: number;
  /** `public`, `unlisted`, `private`. `null` — ще не знаємо. */
  privacy: string | null;
  /** Відео заплановане й ще не вийшло — мить виходу. */
  scheduledAt: number | null;
  /** Лічильники Data API: свіжі, на відміну від аналітики. */
  views: number;
  likes: number | null;
  comments: number | null;
  /** Перегляди за добу життя — порівняння свіжого зі старим за лічильниками. */
  perDay: number;
  /** Приріст переглядів за минулу добу за нашими знімками. */
  dayViews: number | null;
  /** У скільки разів темп вищий за звичайний для каналу. */
  outlier: number | null;
  /** Підсумки за обраний проміжок. `null` — аналітики немає. */
  period: AnalyticsTotals | null;
  /** Підсумки за весь час. */
  lifetime: AnalyticsTotals | null;
  /**
   * Старт: перегляди за перші дні після виходу проти типового серед десяти
   * попередніх відео за ті самі дні їхнього життя. Порівнюється саме старт, бо
   * саме за нього YouTube вирішує, кому показувати відео далі.
   */
  launch: { days: number; views: number; typical: number | null; ratio: number | null } | null;
  /** Скільки глядачів лишається через 30 секунд, 0…1. */
  hold30: number | null;
  /** Задача, якою це відео зробили. `null` — викладали не цим конвеєром. */
  jobId: string | null;
  url: string;
  studioUrl: string;
};

/** Рядок розкладу: джерело трафіку, країна, пристрій, пошуковий запит. */
export type AnalyticsShare = {
  key: string;
  label: string;
  views: number;
  minutes: number;
  /** Частка переглядів у своєму розкладі, 0…1. */
  share: number;
  /** Скільки в середньому дивляться — там, де Google це віддає. */
  avgViewPct?: number | null;
  /** Куди веде рядок: відео чи сайт. */
  url?: string | null;
};

/** Частка глядачів — для віку й статі Google віддає лише відсотки. */
export type AnalyticsPart = { key: string; label: string; share: number };

export type AnalyticsTraffic = {
  /** Типи джерел: пошук, рекомендації, головна… */
  sources: AnalyticsShare[];
  /** Пошукові запити YouTube. */
  search: AnalyticsShare[];
  /** Зовнішні сайти. */
  external: AnalyticsShare[];
  /** Поруч із якими відео нас рекомендують. */
  suggested: AnalyticsShare[];
};

export type AnalyticsAudience = {
  countries: AnalyticsShare[];
  ages: AnalyticsPart[];
  genders: AnalyticsPart[];
  devices: AnalyticsShare[];
  /** Підписані й ні — і скільки дивиться кожна група. */
  subscribed: AnalyticsShare[];
};

/** Точка знімків лічильників: один календарний день за місцевим часом. */
export type AnalyticsDay = {
  day: string;
  subs: number | null;
  views: number;
};

/** Усе, що показує сторінка аналітики, — одним запитом. */
export type AnalyticsBoard = {
  /** Канал підключено — інакше показувати нічого й нема звідки взяти. */
  ready: boolean;
  /** Чому порожньо, якщо порожньо. */
  note: string | null;
  channel: YouTubeChannel | null;
  /** Знімок лічильників. */
  sweep: { running: boolean; startedAt: number | null; at: number | null };
  /** Коли наступне автоматичне оновлення. `null` — лише кнопкою. */
  nextAt: number | null;
  /** Лічильники просто зараз. */
  live: {
    subs: number | null;
    /** Приріст за минулу добу. `null` — порівняти ще нема з чим. */
    subsDay: number | null;
    views: number;
    viewsDay: number | null;
    videos: number;
  };
  /** Знімки лічильників по днях — крива, поки аналітики немає. */
  history: AnalyticsDay[];
  deep: AnalyticsDeep;
  /** `null` — аналітики ще немає, рахувати нема з чого. */
  range: AnalyticsRange | null;
  totals: AnalyticsTotals | null;
  prevTotals: AnalyticsTotals | null;
  series: AnalyticsPoint[];
  /** Попередній проміжок день у день — для порівняння на тому ж графіку. */
  prevSeries: AnalyticsPoint[];
  /**
   * Крок ряду. Довгі проміжки йдуть місяцями: дванадцять років по днях — це
   * чотири тисячі точок, по чотири на піксель. День точки тоді — перше число.
   */
  bucket: AnalyticsBucket;
  /** Відео, що вийшли в проміжку, — мітки на графіку. */
  uploads: { id: string; title: string; day: string }[];
  videos: AnalyticsVideo[];
  traffic: AnalyticsTraffic | null;
  audience: AnalyticsAudience | null;
  /** Медіанний темп каналу за лічильниками — планка для відриву. */
  pace: number | null;
};

/**
 * Утримання: яка частка глядачів дивиться кожну мить відео.
 *
 * Google віддає сто точок уздовж відео. `watch` буває більшим за одиницю — це
 * перемотування назад і повторні перегляди того самого місця.
 */
export type AnalyticsRetention = {
  points: { at: number; watch: number; relative: number | null }[];
  /**
   * Розділи з опису відео, секунди від початку. `loss` — скільки глядачів
   * пішло за розділ, частка тих, хто почав; `null` — крива туди не дістає.
   */
  chapters: { at: number; title: string; loss: number | null }[];
  /** Скільки лишається через 30 секунд. */
  hold30: number | null;
  /** Де глядачі йдуть найшвидше, крім самого початку. */
  drops: { at: number; loss: number; chapter: string | null }[];
  /** На якій частці відео утримання вище, ніж у схожих за тривалістю відео YouTube. */
  aboveTypical: number | null;
  fetchedAt: number;
};

/**
 * Старт відео по днях проти типового для каналу.
 *
 * Перегляди накопичувально від дня виходу. Смуга — середня половина десяти
 * попередніх відео того ж віку: вийти за неї вгору — це вже не випадковість.
 */
export type AnalyticsLaunch = {
  days: {
    day: number;
    views: number | null;
    p25: number | null;
    p50: number | null;
    p75: number | null;
  }[];
  /** Скільки відео склали «типове». */
  sample: number;
};

export type AnalyticsVideoDetail = {
  video: AnalyticsVideo;
  channel: YouTubeChannel | null;
  deep: AnalyticsDeep;
  /** Від дня виходу. */
  series: AnalyticsPoint[];
  bucket: AnalyticsBucket;
  launch: AnalyticsLaunch | null;
  retention: AnalyticsRetention | null;
  /** Звідки приходять саме на це відео — за весь час. */
  traffic: AnalyticsTraffic | null;
};

export type AnalyticsSweepResult = {
  videos: number;
  units: number;
  at: number;
  /** Разом із лічильниками пішло й завантаження аналітики. */
  deep: boolean;
};
