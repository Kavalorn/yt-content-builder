/**
 * Таблиці контексту публікації: книга витрат квоти, підключені канали й
 * A/B-тести викладених відео.
 */
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Книга витрат квоти YouTube Data API.
 *
 * Своя, бо Google не віддає залишку: він рахується з власних записів за
 * тихоокеанську добу. `job_id` навмисно без зовнішнього ключа — витрата
 * лишається в книзі й тоді, коли задачу прибрали.
 *
 * Ключ тут — проєкт Google Cloud, а не канал: квота належить проєкту. Два
 * канали, підключені одним проєктом, витрачають ті самі десять тисяч одиниць;
 * канал зі своїм проєктом — свої. `project` порожній — спільний проєкт із
 * `config.json`; інакше це номер проєкту, з якого починається id клієнта.
 */
export const youtubeQuota = sqliteTable("youtube_quota", {
	id: integer().primaryKey({ autoIncrement: true }),
	ts: integer().notNull(),
	day: text().notNull(),
	op: text().notNull(),
	cost: integer().default(0).notNull(),
	jobId: text("job_id"),
	note: text(),
	project: text(),
},
(table) => [
	index("youtube_quota_day_idx").on(table.project, table.day, table.id),
]);

/**
 * Підключені канали — по рядку на канал.
 *
 * Ключ — id каналу YouTube (`UC…`), а не пошта: під одним Google-акаунтом
 * буває кілька каналів (бренд-акаунти), і розрізняє їх саме id. Той самий id
 * при повторному підключенні оновлює рядок, а не заводить другий, — тому
 * відео й історія каналу переживають і перепідключення, і від'єднання.
 *
 * `tokens_json` порожній — канал від'єднали: він лишається в списку зі своїми
 * відео, але ключа до нього немає. `problem` — Google перестав приймати згоду
 * (протухла, відкликана); записується в мить відмови, щоб панель знала про це
 * без походу в мережу.
 *
 * `contact_email` — пошта для «Business Inquiries» в описі. Три стани, і
 * різниця між двома порожніми навмисна: `NULL` — канал живе з часів, коли
 * канал був один, і пошта береться з `config.json`, як і тоді; порожній рядок
 * — блоку в описі не буде. Новий канал заводиться з порожнім рядком: пошта
 * одного каналу в описах іншого — саме та помилка, якої тут уникають.
 *
 * `video_app` — Remotion-проєкт каналу, шлях від кореня монорепо. Та сама
 * різниця двох порожніх: `NULL` — аппа з `config.json` (канал із часів, коли
 * вона була одна); порожній рядок — аппи ще немає, і відео для каналу не
 * заводяться, доки її не оберуть або не створять.
 *
 * Мова, категорія, приватність, стиль підкладки й ніша: `NULL` — як у
 * `config.json`. Так живе канал, що був до цих колонок; новий заводиться з
 * уже записаними значеннями, і правка конфігу його не зачіпає.
 *
 * `client_id` — OAuth-клієнт, яким видано згоду: токен оновлення діє лише з
 * тим клієнтом, що його видав. `NULL` — спільний клієнт із `config.json`.
 */
export const youtubeChannels = sqliteTable("youtube_channels", {
	id: text().primaryKey(),
	title: text().notNull(),
	handle: text(),
	thumb: text(),
	email: text(),
	tokensJson: text("tokens_json"),
	problem: text(),
	contactEmail: text("contact_email"),
	connectedAt: integer("connected_at"),
	addedAt: integer("added_at").notNull(),
	videoApp: text("video_app"),
	language: text(),
	categoryId: text("category_id"),
	privacy: text(),
	musicCaption: text("music_caption"),
	musicBpm: integer("music_bpm"),
	niche: text(),
	clientId: text("client_id"),
});

/**
 * A/B-тест назви й мініатюри — по рядку на викладене відео.
 *
 * Сам тест іде в YouTube Studio, і API про нього не знає нічого. Тут лежить
 * набір, з яким людина його запускала, і те, що з нього лишилось на відео:
 * інакше через два тижні ніхто б уже не згадав, з чого вибирали.
 *
 * Ключ — відео, а не задача: «опублікувати ще раз» кладе на канал друге відео,
 * і тест у нього свій. `job_id` без зовнішнього ключа — історія тестів
 * переживає прибрану задачу, як і книга квоти.
 *
 * `thumbs_json` — `[{ path, print }]`, варіант A перший; `print` — відбиток
 * картинки (див. `domain/ab-test.ts`), `null` — не знявся. `titles_json` —
 * назви, A перша. `launched_at` ставить людина кнопкою: запустили тест у
 * Studio чи ні, звідси не видно. `kept_*` — номер варіанта, що лишився на
 * відео після тесту; `null` разом із `decided_at` — не з набору.
 */
export const abTests = sqliteTable("ab_tests", {
	videoId: text("video_id").primaryKey(),
	jobId: text("job_id").notNull(),
	channelId: text("channel_id").notNull(),
	createdAt: integer("created_at").notNull(),
	thumbsJson: text("thumbs_json").notNull(),
	titlesJson: text("titles_json").notNull(),
	launchedAt: integer("launched_at"),
	checkedAt: integer("checked_at"),
	problem: text(),
	decidedAt: integer("decided_at"),
	keptThumb: integer("kept_thumb"),
	keptTitle: integer("kept_title"),
},
(table) => [
	index("ab_tests_job_idx").on(table.jobId),
]);
