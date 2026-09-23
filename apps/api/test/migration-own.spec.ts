import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { describe, expect, it } from "vitest";

/**
 * «У кожного каналу — своє» — на базі, яку лишила попередня версія.
 *
 * Міграція переносить те, що вдруге не збереш: список конкурентів, джерела
 * новин і приховане з дошок — і прибирає колонки, на яких усе це трималось. Тому
 * вона перевіряється базою, засіяною рівно так, як її лишала версія з кількома
 * каналами, але спільною розвідкою.
 */

const FOLDER = path.resolve(import.meta.dirname, "..", "src", "platform", "database", "migrations");

function folderUpTo(tag: string): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-mig-"));
  cpSync(FOLDER, dir, { recursive: true });

  const journalPath = path.join(dir, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8")) as { entries: { tag: string }[] };
  const last = journal.entries.findIndex((e) => e.tag === tag);
  if (last < 0) throw new Error(`немає міграції ${tag}`);
  journal.entries = journal.entries.slice(0, last + 1);
  writeFileSync(journalPath, JSON.stringify(journal));
  return dir;
}

function freshDb() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-mig-db-"));
  const sqlite = new Database(path.join(dir, "old.sqlite"));
  // Як у робочій базі: каскади живі, і перебудова чи видалення колонки, що
  // зачепили б залежні рядки, тут і вилізли б.
  sqlite.exec("PRAGMA foreign_keys = ON");
  return sqlite;
}

const FIRST = "UC-first-aaaaaaaaaaaaaaaaa";
const SECOND = "UC-second-bbbbbbbbbbbbbbbb";
const DAY = 86_400_000;
const now = Date.UTC(2026, 8, 23, 12, 0);

/** База з версії 0004: канали вже свої, розвідка ще спільна. */
function oldDatabase(channels: boolean) {
  const sqlite = freshDb();
  migrate(drizzle(sqlite), { migrationsFolder: folderUpTo("0004_channels") });

  if (channels) {
    const channel = sqlite.prepare(
      "INSERT INTO youtube_channels (id, title, tokens_json, contact_email, added_at) VALUES (?, ?, ?, ?, ?)",
    );
    // Другий доданий пізніше, але вставлений першим — власником стає не той,
    // хто першим у таблиці, а той, хто першим підключився.
    channel.run(SECOND, "Другий", null, "", now - DAY);
    channel.run(FIRST, "DevLogic", '{"refreshToken":"x"}', null, now - 30 * DAY);
  }

  sqlite
    .prepare("INSERT INTO jobs (id, title, target_sec, voice, created_at, updated_at, channel_id) VALUES (?, ?, 600, 'daniil', ?, ?, ?)")
    .run("job-1", "Перше", now - DAY, now - DAY, channels ? FIRST : null);

  sqlite
    .prepare("INSERT INTO youtube_quota (ts, day, op, cost) VALUES (?, '2026-09-23', 'videos.list', 1)")
    .run(now);

  const rival = sqlite.prepare(
    "INSERT INTO trend_channels (id, title, uploads, enabled, added_at) VALUES (?, ?, ?, ?, ?)",
  );
  rival.run("UC-on", "Увімкнений", "UU-on", 1, now - 9 * DAY);
  rival.run("UC-off", "Вимкнений", "UU-off", 0, now - 8 * DAY);

  const video = sqlite.prepare(
    `INSERT INTO trend_videos (id, channel_id, title, published_at, views, first_seen, seen_at, hidden)
     VALUES (?, ?, ?, ?, 100, ?, ?, ?)`,
  );
  video.run("v-seen", "UC-on", "Видне", now - DAY, now - DAY, now, 0);
  video.run("v-hidden", "UC-on", "Прибране", now - DAY, now - DAY, now, 1);

  sqlite
    .prepare("INSERT INTO trend_sweeps (started_at, finished_at, channels) VALUES (?, ?, 2)")
    .run(now - 3_600_000, now - 3_500_000);

  const source = sqlite.prepare(
    "INSERT INTO news_sources (id, kind, title, url, enabled, added_at) VALUES (?, ?, ?, ?, ?, ?)",
  );
  source.run("hn", "hn", "Hacker News", "", 1, now - 9 * DAY);
  source.run("github", "github", "GitHub", "", 0, now - 9 * DAY);

  const story = sqlite.prepare(
    `INSERT INTO news_stories (id, source_id, title, url, published_at, first_seen, seen_at, hidden)
     VALUES (?, 'hn', ?, 'https://example.com', ?, ?, ?, ?)`,
  );
  story.run("hn:1", "Видна", now - 3_600_000, now - 3_600_000, now, 0);
  story.run("hn:2", "Прибрана", now - 3_600_000, now - 3_600_000, now, 1);

  sqlite.prepare("INSERT INTO news_sweeps (started_at, finished_at, sources) VALUES (?, ?, 1)").run(now, now);

  return sqlite;
}

const columns = (sqlite: Database.Database, table: string) =>
  (sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);

describe("міграція 0005: у кожного каналу своє", () => {
  it("розвідка переходить до першого каналу — разом із вимкненим і прихованим", () => {
    const sqlite = oldDatabase(true);
    migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

    const follows = sqlite.prepare("SELECT owner, channel_id, enabled FROM trend_follows ORDER BY channel_id").all();
    expect(follows).toEqual([
      { owner: FIRST, channel_id: "UC-off", enabled: 0 },
      { owner: FIRST, channel_id: "UC-on", enabled: 1 },
    ]);
    expect(sqlite.prepare("SELECT owner, video_id FROM trend_hidden").all()).toEqual([
      { owner: FIRST, video_id: "v-hidden" },
    ]);
    expect(sqlite.prepare("SELECT owner FROM trend_sweeps").all()).toEqual([{ owner: FIRST }]);

    const sources = sqlite.prepare("SELECT owner, source_id, enabled FROM news_follows ORDER BY source_id").all();
    expect(sources).toEqual([
      { owner: FIRST, source_id: "github", enabled: 0 },
      { owner: FIRST, source_id: "hn", enabled: 1 },
    ]);
    expect(sqlite.prepare("SELECT owner, story_id FROM news_hidden").all()).toEqual([
      { owner: FIRST, story_id: "hn:2" },
    ]);
    expect(sqlite.prepare("SELECT owner FROM news_sweeps").all()).toEqual([{ owner: FIRST }]);
  });

  it("нічого з каталогу не загубилось, а старі колонки прибрано", () => {
    const sqlite = oldDatabase(true);
    migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

    expect(sqlite.prepare("SELECT count(*) AS n FROM trend_videos").get()).toEqual({ n: 2 });
    expect(sqlite.prepare("SELECT count(*) AS n FROM news_stories").get()).toEqual({ n: 2 });

    expect(columns(sqlite, "trend_channels")).not.toContain("enabled");
    expect(columns(sqlite, "trend_videos")).not.toContain("hidden");
    expect(columns(sqlite, "news_sources")).not.toContain("enabled");
    expect(columns(sqlite, "news_stories")).not.toContain("hidden");

    expect(sqlite.prepare("PRAGMA integrity_check").get()).toEqual({ integrity_check: "ok" });
    expect(sqlite.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });

  it("старі канали, задачі й квота живуть як жили — «як у конфігу»", () => {
    const sqlite = oldDatabase(true);
    migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

    const first = sqlite
      .prepare(
        "SELECT video_app, language, category_id, privacy, music_caption, music_bpm, niche, client_id FROM youtube_channels WHERE id = ?",
      )
      .get(FIRST) as Record<string, unknown>;
    for (const value of Object.values(first)) expect(value).toBe(null);

    expect(sqlite.prepare("SELECT video_app FROM jobs").get()).toEqual({ video_app: null });
    expect(sqlite.prepare("SELECT project FROM youtube_quota").get()).toEqual({ project: null });
  });

  it("без каналів список лишається без власника — його забере перший підключений", () => {
    const sqlite = oldDatabase(false);
    migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

    expect(sqlite.prepare("SELECT DISTINCT owner FROM trend_follows").all()).toEqual([{ owner: "" }]);
    expect(sqlite.prepare("SELECT DISTINCT owner FROM news_follows").all()).toEqual([{ owner: "" }]);
  });
});
