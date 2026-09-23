import { config } from "../../../platform/config";
import { and, desc, eq, isNull, lt, sql, type SQL } from "drizzle-orm";
import { db } from "../../../platform/database/connection";
import { youtubeQuota } from "../infrastructure/persistence/schema";
import { settingsService } from "../../settings/public-api";
import { getState, listJobs } from "../../production/public-api";

/**
 * Скільки квоти YouTube лишилось на сьогодні.
 *
 * ЦЕ РАХУЄТЬСЯ, А НЕ ПИТАЄТЬСЯ. У YouTube Data API немає ендпоінта «скільки в
 * мене лишилось»: залишок видно лише в консолі Google Cloud, з годинною
 * затримкою і не з коду. Тому єдиний спосіб знати число до того, як воно стане
 * помилкою, — записувати кожне власне звернення разом із його ціною.
 *
 * Ціна питання не абстрактна. Доба — 10 000 одиниць, вивантаження відео —
 * 1600, тобто шість роликів, і сьомий впирається в `quotaExceeded` уже ПІСЛЯ
 * того, як людина натиснула «Опублікувати» на готовому відео. Дізнаватись про
 * межу з відмови Google — це дізнаватись найдорожчим із можливих способів.
 *
 * ДОБА ТУТ ТИХООКЕАНСЬКА. Квота обнуляється опівночі в Каліфорнії, а не в нас:
 * для Києва це десята ранку взимку й десята ж улітку — тобто рівно посеред
 * робочого дня. Рахувати за місцевою датою означало б показувати нуль тоді,
 * коли квота вже витрачена, і навпаки.
 *
 * КВОТА — ПРОЄКТУ, А НЕ КАНАЛУ. Канали, підключені спільним проєктом із
 * конфігу, ділять одні десять тисяч; канал зі своїм проєктом має свої. Тому
 * кожен запис знає проєкт, а кожне питання «скільки лишилось» — чий залишок
 * питають. `null` — спільний.
 *
 * ЧИСЛО — НИЖНЯ МЕЖА. Ми знаємо лише свої витрати. Якщо тим самим ключем
 * Google Cloud користується щось іще, справжній залишок менший, і сказати про
 * це має інтерфейс, а не мовчазна відмова. Тому в стані є `since` — з якої
 * миті ведеться облік.
 */

/** Скільки одиниць на добу дає Google. Проєкт може випросити більше — тоді в конфіг. */
const DEFAULT_LIMIT = 10_000;

/**
 * Ціна операцій, які робить цей оркестратор.
 *
 * Числа з документації Google, і розкид у них — три порядки. Саме тому вони
 * лежать таблицею тут, а не вгадуються на місці виклику: `videos.list` за
 * одиницю й `videos.insert` за півтори тисячі виглядають у коді однаково.
 */
export const QUOTA_COSTS = {
  "videos.insert": 1600,
  "videos.update": 50,
  "thumbnails.set": 50,
  "videos.list": 1,
  "channels.list": 1,
  "playlistItems.list": 1,
  "search.list": 100,
} as const;

export type QuotaOp = keyof typeof QUOTA_COSTS;

/** Що людина побачить у списку витрат. Назви ендпоінтів їй ні про що не кажуть. */
const LABELS: Record<string, string> = {
  "videos.insert": "вивантаження відео",
  "videos.update": "перенесення дати виходу",
  "thumbnails.set": "мініатюра",
  "videos.list": "стан відео на каналі",
  "channels.list": "назва каналу",
  "playlistItems.list": "свіжі відео каналу",
  "search.list": "пошук по YouTube",
  quotaExceeded: "Google відмовив: квоту вичерпано",
};

/** Позначка «Google сказав, що квоти більше немає». Ціни не має — запит не виконався. */
const EXHAUSTED = "quotaExceeded";

const SEEDED_KEY = "youtube_quota_since";

// ── доба квоти ──────────────────────────────────────────────────────────────

const ZONE = "America/Los_Angeles";

// `en-CA` дає рівно `YYYY-MM-DD` — те, що добре сортується рядком і лягає в
// колонку `day` без окремого форматера.
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Доба квоти, якій належить мить: `2026-08-26` за тихоокеанським часом. */
export const quotaDay = (ts: number = Date.now()): string => dayFormat.format(ts);

/**
 * Коли квота обнулиться.
 *
 * Пошуком половинним діленням, а не додаванням годин, — саме через переходи на
 * літній час: двічі на рік тихоокеанська доба триває 23 або 25 годин, і
 * арифметика «північ плюс 24» промахнулась би на годину рівно в той день, коли
 * на цю цифру дивляться уважно. Тут же межа шукається по самому календарю:
 * перша мить, яка вже належить наступній добі.
 */
export function nextReset(from: number = Date.now()): number {
  const today = quotaDay(from);

  let lo = from;
  // Доба з запасом: навіть найдовша, 25-годинна, скінчиться раніше.
  let hi = from + 26 * 3_600_000;

  while (hi - lo > 1) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (quotaDay(mid) === today) lo = mid;
    else hi = mid;
  }

  return hi;
}

// ── запис витрат ────────────────────────────────────────────────────────────

type Spend = {
  /** Чий проєкт платить. `null` — спільний. */
  project?: string | null;
  jobId?: string | null;
  /** Що саме поїхало: назва відео. Лишається й після видалення задачі. */
  note?: string | null;
  /** Мить витрати. Інша, ніж «зараз», буває лише при догоні вже відомих витрат. */
  at?: number;
};

/**
 * Списати вартість операції.
 *
 * Списується ПІСЛЯ відповіді Google, а не перед запитом: відмова через саму ж
 * квоту нічого не коштує, і рахувати її означало б віднімати двічі.
 */
export function charge(op: QuotaOp, spend: Spend = {}): number {
  const cost = QUOTA_COSTS[op];
  const ts = spend.at ?? Date.now();

  db.insert(youtubeQuota)
    .values({
      ts,
      day: quotaDay(ts),
      op,
      cost,
      jobId: spend.jobId ?? null,
      note: spend.note ?? null,
      project: spend.project ?? null,
    })
    .run();

  return cost;
}

/**
 * Google відмовив через квоту.
 *
 * Найважливіший рядок у цій книзі: він означає, що наш підрахунок відстав від
 * дійсності — квоти немає, скільки б ми не нарахували. Далі інтерфейс каже
 * «вичерпано» за фактом, а не за арифметикою.
 */
export function markExhausted(note?: string | null, project: string | null = null) {
  db.insert(youtubeQuota)
    .values({
      ts: Date.now(),
      day: quotaDay(),
      op: EXHAUSTED,
      cost: 0,
      jobId: null,
      note: note ?? null,
      project,
    })
    .run();
}

/** Записи саме цього проєкту: спільний — це ті, де проєкту не записано. */
const ofProject = (project: string | null): SQL =>
  project === null ? isNull(youtubeQuota.project) : eq(youtubeQuota.project, project);

// ── стан для панелі ─────────────────────────────────────────────────────────

export type QuotaEntry = {
  id: number;
  ts: number;
  op: string;
  /** Людською мовою: «вивантаження відео», а не `videos.insert`. */
  label: string;
  cost: number;
  jobId: string | null;
  note: string | null;
};

export type QuotaState = {
  /** Чия це квота. `null` — спільний проєкт із конфігу. */
  project: string | null;
  limit: number;
  /** Скільки нарахували ми самі. Нижня межа справжніх витрат. */
  spent: number;
  left: number;
  /** Доба квоти, до якої належать числа. */
  day: string;
  /** Коли обнулиться, у наших мілісекундах. */
  resetAt: number;
  /** Google уже відмовляв сьогодні через квоту — тоді арифметика неважлива. */
  exhausted: boolean;
  /** Ціна однієї публікації — щоб панель не вгадувала її сама. */
  uploadCost: number;
  /** Скільки ще відео влізе сьогодні. */
  uploadsLeft: number;
  entries: QuotaEntry[];
  /** Витрати попередніх діб — щоб було видно звичний темп. */
  history: { day: string; spent: number }[];
  /** З якої миті ведеться облік. Раніше за неї витрат ми не знаємо. */
  since: number | null;
};

/** Скільки рядків показуємо за добу. Більше в смужку каналу все одно не вміститься. */
const ENTRIES_LIMIT = 60;

export function quotaState(project: string | null = null, now: number = Date.now()): QuotaState {
  const day = quotaDay(now);
  // Число з конфігу — про спільний проєкт: заявку на більшу квоту подають за
  // проєкт, і власний проєкт каналу її не успадковує.
  const limit = project === null ? config.youtube?.dailyQuota || DEFAULT_LIMIT : DEFAULT_LIMIT;
  const mine = ofProject(project);

  const rows = db
    .select()
    .from(youtubeQuota)
    .where(and(mine, eq(youtubeQuota.day, day)))
    .orderBy(desc(youtubeQuota.id))
    .limit(ENTRIES_LIMIT)
    .all();

  const spent =
    db
      .select({ total: sql<number | null>`sum(${youtubeQuota.cost})` })
      .from(youtubeQuota)
      .where(and(mine, eq(youtubeQuota.day, day)))
      .get()?.total ?? 0;

  const exhausted = Boolean(
    db
      .select({ n: sql<number>`count(*)` })
      .from(youtubeQuota)
      .where(and(mine, eq(youtubeQuota.day, day), eq(youtubeQuota.op, EXHAUSTED)))
      .get()?.n,
  );

  const history = db
    .select({ day: youtubeQuota.day, spent: sql<number>`sum(${youtubeQuota.cost})` })
    .from(youtubeQuota)
    .where(and(mine, lt(youtubeQuota.day, day)))
    .groupBy(youtubeQuota.day)
    .orderBy(desc(youtubeQuota.day))
    .limit(7)
    .all();

  const left = Math.max(0, limit - spent);
  const since = Number(settingsService.get(SEEDED_KEY)) || null;

  return {
    project,
    limit,
    spent,
    left,
    day,
    resetAt: nextReset(now),
    exhausted,
    uploadCost: QUOTA_COSTS["videos.insert"],
    uploadsLeft: exhausted ? 0 : Math.floor(left / QUOTA_COSTS["videos.insert"]),
    entries: rows.map((r) => ({
      id: r.id,
      ts: r.ts,
      op: r.op,
      label: LABELS[r.op] ?? r.op,
      cost: r.cost,
      jobId: r.jobId,
      note: r.note,
    })),
    history,
    since,
  };
}

/** Чи вистачить квоти на ще одну публікацію — за нашим підрахунком. */
export const canUpload = (project: string | null = null): boolean => {
  const state = quotaState(project);
  return !state.exhausted && state.left >= state.uploadCost;
};

/**
 * Чи можна витратити стільки одиниць, не з'ївши місце під публікацію.
 *
 * Фонові витрати — обхід каналів для трендів — дешеві: дві одиниці на канал.
 * Але вони йдуть самі, без людини, і не мають права стати причиною, чому
 * ввечері не поїхало готове відео. Тому в них своя межа: усе, крім 1600,
 * відкладених під вивантаження.
 */
export function affordable(
  units: number,
  project: string | null = null,
  reserve: number = QUOTA_COSTS["videos.insert"],
): boolean {
  const state = quotaState(project);
  return !state.exhausted && state.left - units >= reserve;
}

// ── догін уже витраченого ───────────────────────────────────────────────────

/**
 * Одноразовий догін: публікації, які сталися сьогодні до того, як завелась ця
 * книга.
 *
 * Без нього перший же день з обліком показував би нуль витрат одразу після
 * вивантаження, зробленого годину тому, — тобто рівно те число, заради якого
 * все й затівалось, і рівно неправильне. Джерело тут надійне: стан задачі
 * зберігає мить публікації й те, чи пішла мініатюра.
 *
 * Кличе це `AppModule` на старті, а не файл під час імпорту: запис у базу з
 * імпорту означав би, що будь-яка згадка про квоту — навіть із тесту чи з
 * консолі — править дані.
 */
export function seedSpentToday(): void {
  db.transaction(() => {
    if (settingsService.get(SEEDED_KEY)) return;

    const today = quotaDay();
    let since = Date.now();

    for (const job of listJobs()) {
      const state = getState(job.id);
      if (!state.publishedAt || quotaDay(state.publishedAt) !== today) continue;

      charge("videos.insert", { jobId: job.id, note: job.title, at: state.publishedAt });
      if (state.publishThumbOk) {
        charge("thumbnails.set", { jobId: job.id, note: job.title, at: state.publishedAt });
      }
      since = Math.min(since, state.publishedAt);
    }

    // Догін іде транзакцією саме заради цього рядка: обірваний посеред роботи
    // запуск не має лишити ні половини витрат, ні позначки, що догін відбувся, —
    // інакше наступний старт нарахував би ті самі публікації вдруге.
    settingsService.set(SEEDED_KEY, String(since));
  });
}
