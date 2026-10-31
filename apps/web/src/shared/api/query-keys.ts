/**
 * Ключі кешу в одному місці.
 *
 * Інвалідація б'є по префіксу: `qk.job(id)` накриває і картку, і виклики, і
 * профілі цієї задачі. Розкидані по компонентах масиви рано чи пізно
 * розходяться на один символ, і тоді екран просто не оновлюється.
 */

export const qk = {
  health: ["health"] as const,
  voices: ["voices"] as const,
  tracks: (neededSec: number) => ["tracks", "list", neededSec] as const,
  pool: ["tracks", "pool"] as const,
  bench: ["tracks", "bench"] as const,

  thumbRefs: ["thumbs", "refs"] as const,
  assetSets: ["library", "sets"] as const,
  /** Пошуки інших знаків: сторінки бібліотеки (`null`) або кроку задачі. */
  logoHunts: (jobId: string | null) => ["library", "hunts", jobId ?? "—"] as const,
  /** Пошуки мемів за запитом — у наборі мемів. */
  memeHunts: (set: string) => ["library", "meme-hunts", set] as const,
  /** Шаблони кроку мініатюри: список, типовий, перевірка напису. */
  thumbTemplates: ["thumbs", "templates"] as const,
  /** Приладова панель справа: баланс OpenRouter і ліміти Claude. */
  usage: ["usage"] as const,
  /** Пісочниця моделей картинок OpenRouter: каталог, прогін і збережені кадри. */
  imageModels: ["thumbs", "lab", "models"] as const,
  imageLab: ["thumbs", "lab", "run"] as const,
  imageLabLibrary: (input: unknown) => ["thumbs", "lab", "library", input] as const,
  imageGalleries: ["thumbs", "lab", "gallery"] as const,
  imageGallery: (model: string | null) => ["thumbs", "lab", "gallery", model ?? "—"] as const,
  /** Пісочниця голосу OpenRouter: каталог, еталони каналу, прогін і записи. */
  voiceModels: ["voice", "models"] as const,
  voiceSamples: ["voice", "samples"] as const,
  /** Голоси локальної озвучки — ті, що обирають у задачі. */
  voiceAnchors: ["voice", "anchors"] as const,
  voiceLab: ["voice", "lab"] as const,
  voiceTakes: ["voice", "takes"] as const,
  voiceTakesOf: (model: string | null) => ["voice", "takes", model ?? "—"] as const,
  /** Пісочниця покращення голосу: моделі, джерела, прогін і збережені прогони. */
  enhanceModels: ["enhance", "models"] as const,
  enhanceSources: ["enhance", "sources"] as const,
  enhanceLab: ["enhance", "lab"] as const,
  enhanceRuns: ["enhance", "runs"] as const,
  enhanceMastering: ["enhance", "mastering"] as const,
  /** A/B-тести всіх відео — історія на сторінці мініатюр. */
  abTests: ["ab-tests"] as const,
  studio: ["studio"] as const,
  youtube: ["youtube"] as const,
  youtubeQuota: ["youtube", "quota"] as const,
  /** Квота належить проєкту Google Cloud; питаємо її за каналом, чий проєкт показати. */
  youtubeQuotaOf: (channel: string | null) => ["youtube", "quota", channel ?? "—"] as const,
  /** Відео-аппи: які є, хто в якій працює, чи стоять залежності. */
  apps: ["apps"] as const,
  constitution: (path: string) => ["apps", "constitution", path] as const,
  /** Моделі підписки Claude: що звірено з Claude Code і що з його оновленням. */
  claudeCatalog: ["models", "claude"] as const,
  /** Вхід Claude Code в акаунт: чи йде він зараз і чи падали виклики на вході. */
  claudeLogin: ["models", "claude", "login"] as const,
  stats: (targetSec: number, musicMode: string) => ["stats", targetSec, musicMode] as const,

  pulse: ["pulse"] as const,

  /** Дошка залежить від фільтрів, тож вони частина ключа; префікс один — `trends`. */
  trendBoard: (owner: string | null, query: string) => ["trends", "board", owner ?? "—", query] as const,

  /**
   * Аналітика каналу: один запит на всю сторінку, свій префікс.
   *
   * Канал — у ключі: перемкнувшись, сторінка бере числа іншого каналу з кешу,
   * а не показує секунду чужі, поки їде відповідь.
   */
  analytics: ["analytics"] as const,
  analyticsOf: (channel: string | null, period: string) => ["analytics", channel ?? "—", period] as const,
  /** Сторінка відео — під тим самим префіксом: «оновити» освіжає й її. */
  analyticsVideo: (id: string) => ["analytics", "video", id] as const,

  /** Інтерес до тем: ряди оновлюються раз на пів доби, тож і префікс свій. */
  interestBoard: (owner: string | null, weeks: number) => ["interest", "board", owner ?? "—", weeks] as const,

  /** Стрічка джерел: окремий префікс — обходиться вона своїм розкладом. */
  newsBoard: (owner: string | null, query: string) => ["news", "board", owner ?? "—", query] as const,
  /** Хід однієї історії для великого графіка — під тим самим префіксом, що й стрічка. */
  newsTrail: (id: string) => ["news", "trail", id] as const,

  /** Стрічка людей — теж своїм розкладом і своїм префіксом. */
  peopleBoard: (owner: string | null, query: string) => ["people", "board", owner ?? "—", query] as const,
  /**
   * Що принесли підписки. Префікс свій — його смикають і люди, і новини:
   * дзвіночок, прибране, обхід міняють те, що там лежить.
   */
  inbox: ["inbox"] as const,
  inboxOf: (owner: string | null, query: string) => ["inbox", owner ?? "—", query] as const,
  /**
   * Модель короткого змісту новин. Не під `news`: стрічку перепитують після
   * кожного обходу й кожного змісту, а вибір моделі від цього не міняється.
   */
  summaryModel: ["summary-model"] as const,

  /** Чернетки форми: список і тіло однієї — під спільним префіксом. */
  drafts: ["drafts"] as const,
  draft: (id: string) => ["drafts", id] as const,

  /** Префікс усіх списків задач — його й інвалідують. */
  jobs: ["jobs"] as const,
  /** Список одного каналу. `null` — каналів ще немає, і список один на всіх. */
  jobsOf: (channel: string | null) => ["jobs", channel ?? "—"] as const,
  job: (id: string) => ["job", id] as const,
  jobDetail: (id: string) => ["job", id, "detail"] as const,
  jobCalls: (id: string) => ["job", id, "calls"] as const,
  jobLive: (id: string) => ["job", id, "live"] as const,
  jobProfiles: (id: string) => ["job", id, "profiles"] as const,
  jobPurge: (id: string) => ["job", id, "purge"] as const,
  /** Версія — початок останнього прогону кроку: після нового дубля список уже інший. */
  jobVoiceChunks: (id: string, version: number | null) => ["job", id, "voice-chunks", version ?? 0] as const,

  defaults: ["defaults"] as const,
  /** Telegram-бот: токен, чат, посилання для прив'язки. */
  telegram: ["telegram"] as const,
  settings: ["settings"] as const,
  session: (sid: string) => ["session", sid] as const,
};
