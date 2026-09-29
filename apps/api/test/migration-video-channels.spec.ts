import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { describe, expect, it } from "vitest";

/**
 * «Відео-аппа одна, тека на канал» — на базі, яку лишила попередня версія.
 *
 * Тека `apps/video-devlogic` переїхала в `apps/video/channels/devlogic`, і база
 * мусить переїхати за нею: у ній і шлях до теки кожного відео, і абсолютні шляхи
 * до мініатюр, кандидатів і варіантів A/B-тесту. Шлях, що лишився старим, —
 * мініатюра, якої панель не покаже, і файл, який `/api/file` відмовиться віддати.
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

const now = Date.UTC(2026, 8, 29, 12, 0);
/** Так шлях лежить у JSON стану: абсолютний, з подвоєними `\`. */
const OLD_THUMB = String.raw`F:\projects\yt-content-builder\apps\video-devlogic\out\thumbs\ember-1\thumb.png`;
const NEW_THUMB = String.raw`F:\projects\yt-content-builder\apps\video\channels\devlogic\out\thumbs\ember-1\thumb.png`;
/** Чужа тека, у назві якої теж є `video-devlogic`, — не шлях до аппи, і чіпати її не можна. */
const FOREIGN = String.raw`D:\backup\video-devlogic-old\thumb.png`;

function oldDatabase() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-mig-db-"));
  const sqlite = new Database(path.join(dir, "old.sqlite"));
  sqlite.exec("PRAGMA foreign_keys = ON");
  migrate(drizzle(sqlite), { migrationsFolder: folderUpTo("0013_thumb_model") });

  sqlite
    .prepare("INSERT INTO youtube_channels (id, title, tokens_json, contact_email, added_at, video_app) VALUES (?, ?, NULL, '', ?, ?)")
    .run("UC-devlogic", "DevLogic", now, "apps/video-devlogic");
  sqlite
    .prepare("INSERT INTO youtube_channels (id, title, tokens_json, contact_email, added_at, video_app) VALUES (?, ?, NULL, '', ?, NULL)")
    .run("UC-first", "Перший", now - 1);

  const job = sqlite.prepare(
    "INSERT INTO jobs (id, title, target_sec, voice, created_at, updated_at, video_app, state_json) VALUES (?, ?, 600, 'daniil', ?, ?, ?, ?)",
  );
  job.run("job-app", "У теці", now, now, "apps/video-devlogic", JSON.stringify({ thumbPath: OLD_THUMB, other: FOREIGN }));
  job.run("job-null", "З конфігу", now, now, null, JSON.stringify({ thumbPath: OLD_THUMB }));

  sqlite
    .prepare("INSERT INTO job_steps (job_id, key, idx, artifacts_json) VALUES (?, 'thumb', 6, ?)")
    .run("job-app", JSON.stringify({ candidates: [OLD_THUMB], outDir: "apps/video-devlogic/out/thumbs" }));
  // Знімок каналу в картці публікації — з його текою, як її бачила панель.
  sqlite
    .prepare("INSERT INTO job_steps (job_id, key, idx, artifacts_json) VALUES (?, 'publish', 7, ?)")
    .run("job-app", JSON.stringify({ channel: { id: "UC-devlogic", app: "apps/video-devlogic", appInherited: true } }));

  sqlite
    .prepare(
      "INSERT INTO ab_tests (video_id, job_id, channel_id, created_at, thumbs_json, titles_json) VALUES (?, ?, ?, ?, ?, '[]')",
    )
    .run("vid-1", "job-app", "UC-devlogic", now, JSON.stringify([{ path: OLD_THUMB }]));

  return sqlite;
}

describe("міграція 0014: тека каналу у відео-аппі", () => {
  const sqlite = oldDatabase();
  migrate(drizzle(sqlite), { migrationsFolder: FOLDER });

  const one = <T>(sql: string, ...args: unknown[]) => sqlite.prepare(sql).get(...args) as T;

  it("тека відео й каналу — нова", () => {
    expect(one<{ video_app: string }>("SELECT video_app FROM jobs WHERE id = 'job-app'").video_app).toBe(
      "apps/video/channels/devlogic",
    );
    expect(one<{ video_app: string }>("SELECT video_app FROM youtube_channels WHERE id = 'UC-devlogic'").video_app).toBe(
      "apps/video/channels/devlogic",
    );
  });

  it("«як у конфігу» лишається «як у конфігу»", () => {
    expect(one<{ video_app: null }>("SELECT video_app FROM jobs WHERE id = 'job-null'").video_app).toBe(null);
    expect(one<{ video_app: null }>("SELECT video_app FROM youtube_channels WHERE id = 'UC-first'").video_app).toBe(null);
  });

  it("абсолютні шляхи в стані переїхали, а чужа тека з тим самим словом у назві — ні", () => {
    const state = JSON.parse(one<{ state_json: string }>("SELECT state_json FROM jobs WHERE id = 'job-app'").state_json);
    expect(state).toEqual({ thumbPath: NEW_THUMB, other: FOREIGN });
    const other = JSON.parse(one<{ state_json: string }>("SELECT state_json FROM jobs WHERE id = 'job-null'").state_json);
    expect(other.thumbPath).toBe(NEW_THUMB);
  });

  it("кандидати кроку й варіанти A/B-тесту — теж", () => {
    const artifacts = JSON.parse(
      one<{ artifacts_json: string }>("SELECT artifacts_json FROM job_steps WHERE job_id = 'job-app' AND key = 'thumb'")
        .artifacts_json,
    );
    expect(artifacts).toEqual({ candidates: [NEW_THUMB], outDir: "apps/video/channels/devlogic/out/thumbs" });

    const publish = JSON.parse(
      one<{ artifacts_json: string }>("SELECT artifacts_json FROM job_steps WHERE job_id = 'job-app' AND key = 'publish'")
        .artifacts_json,
    );
    expect(publish.channel.app).toBe("apps/video/channels/devlogic");

    const thumbs = JSON.parse(one<{ thumbs_json: string }>("SELECT thumbs_json FROM ab_tests").thumbs_json);
    expect(thumbs).toEqual([{ path: NEW_THUMB }]);
  });
});
