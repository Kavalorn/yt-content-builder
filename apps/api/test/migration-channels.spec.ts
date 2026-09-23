import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { describe, expect, it } from "vitest";

/**
 * Переїзд на кілька каналів — на базі, яку лишив старий код.
 *
 * Міграція написана руками й переносить те, що вдруге не збереш: згоду
 * каналу, прив'язку всіх відео і вже зібрану історію аналітики. Тому вона
 * перевіряється не порожньою базою (таку проходить кожен файл тестів), а
 * базою, засіяною рівно так, як її лишала версія з одним каналом.
 *
 * Своя база, свій файл і свій драйвер: застосунок тут не піднімається —
 * перевіряється сама міграція, а не те, що код робить із її результатом.
 */

const FOLDER = path.resolve(import.meta.dirname, "..", "src", "platform", "database", "migrations");

/** Копія тек міграцій, у якій журнал обрізано до названої. */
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
  // Як у робочій базі: з увімкненими ключами перебудова таблиці, на яку
  // посилаються, стерла б залежні рядки каскадом — і саме це тут і ловимо.
  sqlite.exec("PRAGMA foreign_keys = ON");
  return sqlite;
}

const CHANNEL = "UCR3L13itlURaI7auBOZFhUw";
const DAY = 86_400_000;

/** База з версії, де канал був один: до 0003 включно, з даними. */
function oldDatabase(withToken: boolean) {
  const sqlite = freshDb();
  migrate(drizzle(sqlite), { migrationsFolder: folderUpTo("0003_analytics") });

  const now = Date.UTC(2026, 8, 22, 20, 15);
  if (withToken) {
    sqlite
      .prepare("INSERT INTO settings (key, value) VALUES ('youtube_tokens', ?)")
      .run(
        JSON.stringify({
          refreshToken: "1//refresh",
          accessToken: "ya29.access",
          expiresAt: now + 3_000_000,
          scope: "https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.upload",
          channelId: CHANNEL,
          channelTitle: "DevLogic",
          connectedAt: now,
        }),
      );
  }

  const job = sqlite.prepare(
    "INSERT INTO jobs (id, title, target_sec, voice, created_at, updated_at) VALUES (?, ?, 600, 'daniil', ?, ?)",
  );
  job.run("job-1", "Перше", now - 9 * DAY, now - 9 * DAY);
  job.run("job-2", "Друге", now - DAY, now - DAY);

  sqlite
    .prepare(
      `INSERT INTO channel_videos (id, title, published_at, views, job_id, first_seen, seen_at)
       VALUES ('vid-1', 'Відео', ?, 1200, 'job-1', ?, ?)`,
    )
    .run(now - 8 * DAY, now - 2 * DAY, now);

  const videoDay = sqlite.prepare(
    "INSERT INTO video_days (video_id, day, ts, views) VALUES ('vid-1', ?, ?, ?)",
  );
  videoDay.run("2026-09-21", now - DAY, 1100);
  videoDay.run("2026-09-22", now, 1200);

  const channelDay = sqlite.prepare(
    "INSERT INTO channel_days (day, ts, subs, views, video_count) VALUES (?, ?, ?, ?, 23)",
  );
  channelDay.run("2026-09-21", now - DAY, 410, 51_000);
  channelDay.run("2026-09-22", now, 415, 52_300);

  return sqlite;
}

const all = (sqlite: Database.Database, query: string) => sqlite.prepare(query).all() as Record<string, unknown>[];

describe("міграція на кілька каналів", () => {
  it("тодішній канал переїжджає разом зі згодою й стає обраним", () => {
    const sqlite = oldDatabase(true);
    migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

    const [row, ...rest] = all(sqlite, "SELECT * FROM youtube_channels");
    expect(rest).toEqual([]);
    expect(row).toMatchObject({ id: CHANNEL, title: "DevLogic", email: null, problem: null });
    // NULL — «з конфігу», як і досі: опис тодішнього каналу не має змінитись.
    expect(row!.contact_email).toBe(null);

    const tokens = JSON.parse(String(row!.tokens_json)) as Record<string, unknown>;
    expect(tokens).toMatchObject({ refreshToken: "1//refresh", accessToken: "ya29.access" });
    expect(String(tokens.scope)).toContain("auth/youtube");

    const settings = Object.fromEntries(
      all(sqlite, "SELECT key, value FROM settings").map((r) => [r.key, r.value]),
    );
    expect(settings.youtube_active_channel).toBe(CHANNEL);
    // Ключ більше не лежить у двох місцях.
    expect(settings.youtube_tokens).toBeUndefined();
  });

  it("усі відео й уся аналітика — за ним, і нічого не загубилось", () => {
    const sqlite = oldDatabase(true);
    migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

    expect(all(sqlite, "SELECT DISTINCT channel_id AS c FROM jobs")).toEqual([{ c: CHANNEL }]);
    expect(all(sqlite, "SELECT channel_id, job_id FROM channel_videos")).toEqual([
      { channel_id: CHANNEL, job_id: "job-1" },
    ]);

    expect(all(sqlite, "SELECT channel_id, day, subs, views FROM channel_days ORDER BY day")).toEqual([
      { channel_id: CHANNEL, day: "2026-09-21", subs: 410, views: 51_000 },
      { channel_id: CHANNEL, day: "2026-09-22", subs: 415, views: 52_300 },
    ]);

    // Головне: історія відео пережила міграцію. Перебудова батьківської
    // таблиці з увімкненими ключами стерла б її каскадом без жодної помилки.
    expect(all(sqlite, "SELECT day, views FROM video_days ORDER BY day")).toEqual([
      { day: "2026-09-21", views: 1100 },
      { day: "2026-09-22", views: 1200 },
    ]);
  });

  it("два канали можуть мати знімок за той самий день", () => {
    const sqlite = oldDatabase(true);
    migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

    sqlite
      .prepare("INSERT INTO channel_days (channel_id, day, ts, subs, views) VALUES ('UC-other', '2026-09-22', 1, 5, 50)")
      .run();
    expect(all(sqlite, "SELECT count(*) AS n FROM channel_days WHERE day = '2026-09-22'")).toEqual([{ n: 2 }]);
  });

  it("без згоди — просто без каналу: відео чекають першого підключення", () => {
    const sqlite = oldDatabase(false);
    migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

    expect(all(sqlite, "SELECT * FROM youtube_channels")).toEqual([]);
    expect(all(sqlite, "SELECT DISTINCT channel_id AS c FROM jobs")).toEqual([{ c: null }]);
    expect(
      all(sqlite, "SELECT value FROM settings WHERE key = 'youtube_active_channel'"),
    ).toEqual([]);
  });
});
