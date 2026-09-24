/**
 * Таблиці аналітики власного каналу.
 *
 * Три, і кожна відповідає на своє питання. `channel_videos` — що зараз на
 * каналі й з якими числами. `channel_days` і `video_days` — якими ті числа
 * були раніше.
 *
 * ЧОМУ ІСТОРІЮ ДОВОДИТЬСЯ ВЕСТИ САМИМ. YouTube Data API віддає лише поточні
 * підсумки: скільки переглядів у відео ЗАРАЗ. Скільки їх було тиждень тому, він
 * не скаже — це вміє інший API, аналітичний, на який згоди в нас поки немає.
 * Тому єдиний спосіб побачити криву росту — записувати підсумки щодня самим. І
 * саме тому записувати їх треба з першого ж дня: пропущений тиждень не
 * надолужиться ніколи, його просто не буде в жодному джерелі.
 *
 * День, а не мить, узято ключем навмисно. Обхід може статись двічі на добу або
 * жодного разу; якби кожен писав окремий рядок, крива залежала б від того, о
 * котрій людина відкрила сторінку. Один рядок на добу, який переписується
 * свіжішим, дає рівний ряд, на якому «плюс сто переглядів за день» означає саме
 * те, що написано.
 *
 * КАНАЛІВ КІЛЬКА, і числа кожного свої. `channel_id` — id каналу YouTube без
 * зовнішнього ключа: канал можуть прибрати зі списку, а його історія має
 * дочекатись повернення — зібрати її вдруге не буде звідки.
 */
import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Відео каналу — таким, яким його бачить YouTube зараз.
 *
 * `job_id` — ниточка до задачі, якою це відео зробили. Її немає у відео,
 * викладених руками до появи конвеєра, і саме тому вона тут: на одному екрані
 * видно, що конвеєр робить краще або гірше за руки.
 */
export const channelVideos = sqliteTable("channel_videos", {
  id: text().primaryKey(),
  title: text().notNull(),
  publishedAt: integer("published_at").notNull(),
  durationSec: integer("duration_sec").default(0).notNull(),
  thumb: text(),
  views: integer().default(0).notNull(),
  likes: integer(),
  comments: integer(),
  jobId: text("job_id"),
  /** Коли відео вперше побачив обхід — не те саме, що дата публікації. */
  firstSeen: integer("first_seen").notNull(),
  seenAt: integer("seen_at").notNull(),
  /**
   * Чиє це відео. Може бути порожнім лише в рядках, записаних до того, як
   * каналів стало кілька, — міграція розносить їх по єдиному тодішньому каналу.
   */
  channelId: text("channel_id"),
  /** `public`, `unlisted`, `private`. `null` — записано до того, як це питали. */
  privacy: text(),
  /** Заплановане відео: мить виходу. Поки воно не вийшло, рівняти його нема з чим. */
  scheduledAt: integer("scheduled_at"),
  /** Розділи з опису: `[{ at, title }]`, секунди від початку. */
  chaptersJson: text("chapters_json"),
}, (table) => [
  index("channel_videos_published_idx").on(table.publishedAt),
  index("channel_videos_channel_idx").on(table.channelId, table.publishedAt),
]);

/** Підсумки каналу на кінець доби: один рядок на канал на день. */
export const channelDays = sqliteTable("channel_days", {
  channelId: text("channel_id").notNull(),
  /** `YYYY-MM-DD` за місцевим часом — тим самим, яким людина дивиться на графік. */
  day: text().notNull(),
  /** Мить, якою знято цей рядок. Видно, наскільки свіже останнє число. */
  ts: integer().notNull(),
  /** Підписники. `null` — канал їх ховає. */
  subs: integer(),
  views: integer().default(0).notNull(),
  videoCount: integer("video_count").default(0).notNull(),
}, (table) => [
  primaryKey({ columns: [table.channelId, table.day] }),
]);

/** Підсумки відео на кінець доби: один рядок на відео на день. */
export const videoDays = sqliteTable("video_days", {
  videoId: text("video_id").notNull().references(() => channelVideos.id, { onDelete: "cascade" }),
  day: text().notNull(),
  ts: integer().notNull(),
  views: integer().default(0).notNull(),
  likes: integer(),
  comments: integer(),
}, (table) => [
  primaryKey({ columns: [table.videoId, table.day] }),
  index("video_days_day_idx").on(table.day),
]);

// ── YouTube Analytics ───────────────────────────────────────────────────────
//
// Знімки вище — «скільки було на лічильнику того дня». Таблиці нижче — те, що
// віддає аналітика: «що сталось того дня», з часом перегляду й підписками.
// Історію тут не накопичуємо самі — Google віддає її від першого дня, — а
// тримаємо копією, щоб сторінка рахувала, не виходячи в мережу. Тому й не
// чистимо: пропажу завжди можна забрати знову, а рядок на відео на день — це
// десятки тисяч рядків навіть за роки.
//
// Дні тут — дні YouTube, за тихоокеанським часом, і з місцевими днями знімків
// вони не змішуються: це два різні ряди, і кожен підписаний своїм джерелом.

/** Спільні колонки дня — для каналу й для відео однакові. */
const dayColumns = () => ({
  day: text().notNull(),
  views: integer().default(0).notNull(),
  minutes: real().default(0).notNull(),
  /** Середня тривалість перегляду, секунди. */
  avgViewSec: real("avg_view_sec"),
  /** Середня частка переглянутого, 0…1 (Google віддає відсотки — ділимо при записі). */
  avgViewPct: real("avg_view_pct"),
  subsGained: integer("subs_gained").default(0).notNull(),
  subsLost: integer("subs_lost").default(0).notNull(),
  likes: integer().default(0).notNull(),
  comments: integer().default(0).notNull(),
  shares: integer().default(0).notNull(),
});

export const analyticsChannelDays = sqliteTable("analytics_channel_days", {
  channelId: text("channel_id").notNull(),
  ...dayColumns(),
}, (table) => [
  primaryKey({ columns: [table.channelId, table.day] }),
]);

/** Без зовнішнього ключа на відео: відео прибирають з каналу, а його минуле лишається правдою. */
export const analyticsVideoDays = sqliteTable("analytics_video_days", {
  videoId: text("video_id").notNull(),
  channelId: text("channel_id").notNull(),
  ...dayColumns(),
}, (table) => [
  primaryKey({ columns: [table.videoId, table.day] }),
  index("analytics_video_days_channel_idx").on(table.channelId, table.day),
]);

/** Покази мініатюри й CTR за день — зі звіту Reporting API, рядок на відео. */
export const analyticsReachDays = sqliteTable("analytics_reach_days", {
  videoId: text("video_id").notNull(),
  channelId: text("channel_id").notNull(),
  day: text().notNull(),
  impressions: integer().default(0).notNull(),
  /** 0…1. */
  ctr: real().default(0).notNull(),
}, (table) => [
  primaryKey({ columns: [table.videoId, table.day] }),
  index("analytics_reach_days_channel_idx").on(table.channelId, table.day),
]);

/**
 * Розклад за проміжок: джерела, запити, країни, вік, пристрої, утримання.
 *
 * Рядки лежать JSON-ом, а не таблицею на кожен вид: їх читають лише цілком і
 * лише для показу, а видів — десяток, і в кожного свої колонки.
 */
export const analyticsSlices = sqliteTable("analytics_slices", {
  channelId: text("channel_id").notNull(),
  /** Порожньо — канал цілком. */
  videoId: text("video_id").default("").notNull(),
  kind: text().notNull(),
  period: text().notNull(),
  startDay: text("start_day").notNull(),
  endDay: text("end_day").notNull(),
  fetchedAt: integer("fetched_at").notNull(),
  rowsJson: text("rows_json").notNull(),
}, (table) => [
  primaryKey({ columns: [table.channelId, table.videoId, table.kind, table.period] }),
]);

/** Стан завантаження каналу — те, що інакше загубилось би з перезапуском сервера. */
export const analyticsSync = sqliteTable("analytics_sync", {
  channelId: text("channel_id").primaryKey(),
  /** Остання вдала синхронізація. */
  syncedAt: integer("synced_at"),
  /** Остання спроба — вдала чи ні. */
  attemptAt: integer("attempt_at"),
  /** Останній день, за який у Google є числа. */
  through: text(),
  problem: text(),
  /** Чого бракує: `consent` — згоди, `api` — увімкненого API. */
  needs: text(),
  enableUrl: text("enable_url"),
  /** Щоденний звіт про покази: id задачі в Reporting API і коли її завели. */
  reachJob: text("reach_job"),
  reachJobAt: integer("reach_job_at"),
  /** `createTime` найсвіжішого забраного звіту — далі питаємо лише новіші. */
  reachAfter: text("reach_after"),
  /**
   * Які дні звіти вже покрили. Окремо від самих рядків: день без жодного
   * показу рядків не має, але покритий — і нуль у ньому правдивий.
   */
  reachFrom: text("reach_from"),
  reachTo: text("reach_to"),
  reachProblem: text("reach_problem"),
  reachNeeds: text("reach_needs"),
  reachEnableUrl: text("reach_enable_url"),
});
