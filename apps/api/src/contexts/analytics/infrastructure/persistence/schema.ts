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
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
