import type { Database as Sqlite } from "better-sqlite3";
import { STEP_KEYS, type StepKey } from "../../src/platform/config";
import { JobRepository } from "../../src/contexts/production/infrastructure/persistence/job.repository";
import { db } from "../../src/platform/database/connection";
import { QuotaDay } from "../../src/contexts/publishing/public-api";
import { FROZEN } from "../frozen";

/**
 * Дані, на яких знімається договір.
 *
 * Не «щось у таблицях», а зріз, де кожен стан зустрічається хоча б раз: задача
 * на паузі й задача, що дійшла до мініатюри; канал трендів зі сплеском і канал
 * з рівним фоном; новина свіжа й новина на межі вікна; витрачена квота.
 * Порожня база показала б лише порожні списки — тобто нічого.
 *
 * Усі часи рахуються від `FROZEN`, тому знімок не старіє.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (agoMs: number): number => FROZEN.getTime() - agoMs;

type Mode = "auto" | "confirm";

const modes = (custom: Partial<Record<StepKey, Mode>> = {}) =>
  Object.fromEntries(STEP_KEYS.map((key) => [key, custom[key] ?? "auto"])) as Record<StepKey, Mode>;

export function seed(sqlite: Sqlite): void {
  seedJobs(sqlite);
  seedChannels(sqlite);
  seedTrends(sqlite);
  seedNews(sqlite);
  seedInterest(sqlite);
  seedQuota(sqlite);
  seedSettings(sqlite);
}

/** Дві задачі: одна стоїть на підтвердженні сценарію, друга дійшла до мініатюри. */
function seedJobs(sqlite: Sqlite): void {
  const jobs = new JobRepository(db);
  jobs.create({
    id: "job-paused",
    title: "Чому локальні моделі просять чергу до відеокарти",
    description: "Розбір черги до GPU",
    targetSec: 600,
    voice: "daniil",
    musicMode: "pick",
    musicTrack: null,
    musicDurationSec: null,
    modes: modes({ script: "confirm" }),
  });

  jobs.create({
    id: "job-rendered",
    title: "17 000 токенів за секунду",
    description: "Чип, який змінює правила",
    targetSec: 900,
    voice: "daniil",
    musicMode: "generate",
    musicTrack: null,
    musicDurationSec: 240,
    modes: modes({ thumb: "confirm" }),
  });

  const job = sqlite.prepare(
    "UPDATE jobs SET status = ?, cost_usd = ?, created_at = ?, updated_at = ? WHERE id = ?",
  );
  job.run("waiting", 0.42, at(3 * HOUR), at(2 * HOUR), "job-paused");
  job.run("waiting", 4.5, at(2 * DAY), at(30 * 60_000), "job-rendered");

  const step = sqlite.prepare(
    `UPDATE job_steps
        SET status = ?, started_at = ?, finished_at = ?, cost_usd = ?, worked_ms = ?, started_ok = ?
      WHERE job_id = ? AND key = ?`,
  );

  // Перша: сценарій написаний і чекає людину.
  step.run("waiting", at(3 * HOUR), at(2 * HOUR), 0.42, 55 * 60_000, 1, "job-paused", "script");

  // Друга: усе до рендеру зроблено, мініатюра чекає дозволу початись.
  const done: [StepKey, number, number][] = [
    ["script", 2 * DAY, 1.1],
    ["voice", 2 * DAY - HOUR, 0],
    ["storyboard", 2 * DAY - 1.5 * HOUR, 0],
    ["music", 2 * DAY - 2 * HOUR, 0],
    ["assets", 2 * DAY - 3 * HOUR, 0],
    ["scenes", 2 * DAY - 4 * HOUR, 3.4],
    ["render", 2 * DAY - 6 * HOUR, 0],
  ];
  for (const [key, ago, cost] of done) {
    step.run("done", at(ago), at(ago - 30 * 60_000), cost, 30 * 60_000, 1, "job-rendered", key);
  }
  step.run("awaiting_input", null, null, 0, 0, 0, "job-rendered", "thumb");

  const event = sqlite.prepare(
    "INSERT INTO events (id, job_id, step_key, ts, level, message) VALUES (?, ?, ?, ?, ?, ?)",
  );
  event.run(1, "job-paused", "script", at(3 * HOUR), "info", "крок 1/8: сценарій");
  event.run(2, "job-paused", "script", at(2 * HOUR + 300_000), "talk", "Claude: зібрав структуру з трьох актів");
  event.run(3, "job-paused", "script", at(2 * HOUR), "info", "сценарій готовий — чекаю підтвердження");
  event.run(4, "job-rendered", "render", at(6 * HOUR), "info", "рендер завершено за 41 хв");

  const call = sqlite.prepare(
    `INSERT INTO claude_calls (id, job_id, step_key, label, session_id, resumed, model, ts,
                               duration_ms, cost_usd, num_turns, in_tokens, out_tokens,
                               cache_write, cache_read)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  call.run(1, "job-paused", "script", "сценарій", "sess-paused", 0, "sonnet", at(2 * HOUR), 3_300_000, 0.42, 7, 18_400, 9_100, 12_000, 240_000);
  call.run(2, "job-rendered", "scenes", "сцени", "sess-rendered", 0, "sonnet", at(2 * DAY - 4 * HOUR), 5_400_000, 3.4, 14, 42_000, 21_000, 30_000, 900_000);
}

/**
 * Два чужі канали: в одного сплеск, у другого рівний фон — на них і видно
 * різницю. Стежить за ними основний канал; у запасного список порожній — так
 * і видно, що розвідка в кожного своя.
 */
function seedTrends(sqlite: Sqlite): void {
  const channel = sqlite.prepare(
    `INSERT INTO trend_channels (id, title, handle, uploads, thumb, subs,
                                 added_at, checked_at, median, sample)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  channel.run("ch-spike", "Канал зі сплеском", "@spike", "UUspike", null, 120_000, at(30 * DAY), at(2 * HOUR), 40_000, 12);
  channel.run("ch-flat", "Рівний канал", "@flat", "UUflat", null, 900_000, at(30 * DAY), at(2 * HOUR), 500_000, 20);

  const follow = sqlite.prepare(
    "INSERT INTO trend_follows (owner, channel_id, enabled, added_at) VALUES (?, ?, ?, ?)",
  );
  follow.run("UC-fixture-main", "ch-spike", 1, at(30 * DAY));
  follow.run("UC-fixture-main", "ch-flat", 1, at(30 * DAY));

  const video = sqlite.prepare(
    `INSERT INTO trend_videos (id, channel_id, title, published_at, duration_sec, views, likes,
                               comments, thumb, first_seen, seen_at, prev_views, prev_seen)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  video.run("v-spike", "ch-spike", "Мала модель обігнала велику", at(2 * DAY), 780, 512_000, 24_000, 1_800, null, at(2 * DAY), at(2 * HOUR), 410_000, at(26 * HOUR));
  video.run("v-normal", "ch-spike", "Звичайний випуск", at(9 * DAY), 640, 38_000, 900, 60, null, at(9 * DAY), at(2 * HOUR), 37_000, at(26 * HOUR));
  video.run("v-flat", "ch-flat", "Огляд тижня", at(3 * DAY), 900, 505_000, 12_000, 400, null, at(3 * DAY), at(2 * HOUR), 480_000, at(26 * HOUR));
  video.run("v-short", "ch-spike", "Коротке", at(DAY), 45, 90_000, 3_000, 40, null, at(DAY), at(2 * HOUR), 50_000, at(26 * HOUR));

  sqlite
    .prepare(
      `INSERT INTO trend_sweeps (id, started_at, finished_at, reason, channels, videos, fresh, units, owner)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(1, at(2 * HOUR), at(2 * HOUR - 90_000), "watch", 2, 4, 1, 14, "UC-fixture-main");
}

/** Джерело новин і три історії: гаряча, тепла й на межі вікна. */
function seedNews(sqlite: Sqlite): void {
  sqlite
    .prepare(
      `INSERT INTO news_sources (id, kind, title, url, added_at, checked_at, median, sample)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run("src-hn", "hn", "Hacker News", "https://news.ycombinator.com", at(30 * DAY), at(HOUR), 120, 40);
  sqlite
    .prepare("INSERT INTO news_follows (owner, source_id, enabled, added_at) VALUES (?, ?, ?, ?)")
    .run("UC-fixture-main", "src-hn", 1, at(30 * DAY));

  const story = sqlite.prepare(
    `INSERT INTO news_stories (id, source_id, title, url, discussion, author, published_at,
                               first_seen, seen_at, score, comments, prev_score, prev_seen)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  story.run("st-hot", "src-hn", "Нова відкрита модель тримає 128k контексту", "https://example.com/hot", "https://news.ycombinator.com/item?id=1", "anon", at(4 * HOUR), at(4 * HOUR), at(HOUR), 940, 310, 620, at(3 * HOUR));
  story.run("st-warm", "src-hn", "Драйвери прискорили inference на 12%", "https://example.com/warm", null, "anon", at(DAY), at(DAY), at(HOUR), 180, 44, 150, at(3 * HOUR));
  story.run("st-edge", "src-hn", "Стара новина на межі вікна", "https://example.com/edge", null, "anon", at(6 * DAY), at(6 * DAY), at(HOUR), 95, 12, 95, at(3 * HOUR));

  sqlite
    .prepare(
      `INSERT INTO news_sweeps (id, started_at, finished_at, reason, sources, stories, fresh, owner)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(1, at(HOUR), at(HOUR - 20_000), "watch", 1, 3, 1, "UC-fixture-main");
}

/**
 * Тема інтересу, згадана в назві відео зі сплеском: стаття, що виросла за
 * тиждень, і Hacker News, де була одна хвиля місяць тому. Ряди прочитані на
 * десять тижнів — решта графіка стоїть «не знаємо». У статті один день
 * пропущено: тиждень із ним добудовується, а не провалюється.
 */
function seedInterest(sqlite: Sqlite): void {
  const last = Math.floor(FROZEN.getTime() / DAY) - 1;
  sqlite
    .prepare("INSERT INTO interest_topics (id, owner, title, wiki, added_at) VALUES (?, ?, ?, ?, ?)")
    .run(1, "UC-fixture-main", "модель", "Large language model", at(70 * DAY));

  const series = sqlite.prepare(
    "INSERT INTO interest_series (source, key, from_day, to_day, checked_at, error) VALUES (?, ?, ?, ?, ?, ?)",
  );
  series.run("wiki", "Large language model", last - 69, last, at(3 * HOUR), null);
  series.run("hn", "модель", last - 69, last, at(3 * HOUR), null);

  const point = sqlite.prepare("INSERT INTO interest_points (source, key, day, value) VALUES (?, ?, ?, ?)");
  for (let day = last - 69; day <= last; day += 1) {
    if (day !== last - 20) point.run("wiki", "Large language model", day, day > last - 7 ? 2_500 : 1_000);
    point.run("hn", "модель", day, day === last - 30 ? 420 : day === last - 29 ? 60 : 0);
  }
}

/** Витрачена квота: видно і залишок, і те, з чого він склався. */
function seedQuota(sqlite: Sqlite): void {
  const day = QuotaDay.of(FROZEN.getTime());
  const row = sqlite.prepare(
    "INSERT INTO youtube_quota (id, ts, day, op, cost, job_id, note) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  row.run(1, at(5 * HOUR), day, "search.list", 100, null, null);
  row.run(2, at(4 * HOUR), day, "playlistItems.list", 1, null, null);
  row.run(3, at(3 * HOUR), day, "videos.list", 1, null, null);
  // Витрата власного проєкту запасного каналу — у спільну квоту вона не йде.
  sqlite
    .prepare(
      "INSERT INTO youtube_quota (id, ts, day, op, cost, job_id, note, project) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .run(4, at(2 * HOUR), day, "channels.list", 1, null, "свій проєкт", "123456789012");
}

/**
 * Два канали: живий обраний і від'єднаний.
 *
 * Друга задача прив'язана до першого, перша — ні: так у знімку видно обидва
 * випадки, і «своя» задача, і та, що йде за обраним. Ключі вигадані й ніколи
 * нікуди не йдуть — договір мережі не чіпає.
 */
function seedChannels(sqlite: Sqlite): void {
  const row = sqlite.prepare(
    `INSERT INTO youtube_channels
       (id, title, handle, thumb, email, tokens_json, problem, contact_email, connected_at, added_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
  );
  const tokens = JSON.stringify({
    refreshToken: "fixture-refresh",
    accessToken: "fixture-access",
    expiresAt: at(-DAY),
    scope: "https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.upload",
  });
  row.run("UC-fixture-main", "DevLogic", "@devlogic", "https://yt3.example/main.jpg", "main@example.com", tokens, "biz@example.com", at(30 * DAY), at(30 * DAY));
  row.run("UC-fixture-spare", "Запасний", null, null, "spare@example.com", null, "", at(10 * DAY), at(10 * DAY));

  /*
   * Запасний — такий, яким заводиться новий канал: зі своїми налаштуваннями,
   * без теки (порожній рядок) і з власним проєктом Google Cloud. Основний живе
   * з часів одного каналу — усе в нього як у конфігу (NULL).
   */
  sqlite
    .prepare(
      `UPDATE youtube_channels
       SET video_app = '', language = 'en', category_id = '27', privacy = 'unlisted',
           music_caption = 'warm acoustic guitar, soft brushes, no vocals', music_bpm = 84,
           niche = 'Друге життя старої техніки', client_id = '123456789012-fixture.apps.googleusercontent.com'
       WHERE id = 'UC-fixture-spare'`,
    )
    .run();

  sqlite.prepare("UPDATE jobs SET channel_id = ? WHERE id = ?").run("UC-fixture-main", "job-rendered");
  // Задача, заведена вже з текою каналу: у договорі видно обидва випадки.
  sqlite.prepare("UPDATE jobs SET video_app = ? WHERE id = ?").run("apps/video/channels/devlogic", "job-rendered");
  sqlite
    .prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('youtube_active_channel', ?)")
    .run("UC-fixture-main");
}

function seedSettings(sqlite: Sqlite): void {
  const row = sqlite.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
  row.run("auto_resume_on_limit", "1");
  row.run("log_talk", "1");
}
