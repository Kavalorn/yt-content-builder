import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { describe, expect, it } from "vitest";

/**
 * «Шаблон мініатюри за замовчуванням — свій у каналу» — на базі, яку лишила
 * попередня версія, де він був один на всіх.
 *
 * Канал, що вже малював спільним, має малювати ним і далі. Канал, у якого задач
 * ще не було, отримати його не повинен: шаблон сусіда — чужий вигляд мініатюр.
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

const now = Date.UTC(2026, 8, 30, 12, 0);

function oldDatabase(channels: string[], withJobs: string[], legacy: string | null) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-mig-db-"));
  const sqlite = new Database(path.join(dir, "old.sqlite"));
  migrate(drizzle(sqlite), { migrationsFolder: folderUpTo("0014_video_channels") });

  const channel = sqlite.prepare(
    "INSERT INTO youtube_channels (id, title, tokens_json, contact_email, added_at) VALUES (?, ?, NULL, '', ?)",
  );
  for (const id of channels) channel.run(id, id, now);
  const job = sqlite.prepare(
    "INSERT INTO jobs (id, title, target_sec, voice, created_at, updated_at, channel_id) VALUES (?, 'відео', 600, 'daniil', ?, ?, ?)",
  );
  for (const id of withJobs) job.run(`job-${id}`, now, now, id);
  if (legacy !== null) sqlite.prepare("INSERT INTO settings (key, value) VALUES ('thumb.defaultTemplate', ?)").run(legacy);

  migrate(drizzle(sqlite), { migrationsFolder: FOLDER });
  const read = (key: string) =>
    (sqlite.prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined)?.value;
  return { defaults: JSON.parse(read("thumb.defaultTemplates") ?? "null"), legacy: read("thumb.defaultTemplate") };
}

describe("міграція 0015: шаблон мініатюри за замовчуванням — свій у каналу", () => {
  it("спільний дістається каналу з задачами, а новому — ні", () => {
    const { defaults, legacy } = oldDatabase(["UC-dev", "UC-stoic"], ["UC-dev"], "tmpl-1");
    expect(defaults).toEqual({ "": "tmpl-1", "UC-dev": "tmpl-1" });
    expect(legacy).toBeUndefined();
  });

  it("єдиний канал отримує його й без задач", () => {
    expect(oldDatabase(["UC-only"], [], "tmpl-1").defaults).toEqual({ "": "tmpl-1", "UC-only": "tmpl-1" });
  });

  it("не було спільного — ні в кого немає", () => {
    expect(oldDatabase(["UC-dev"], ["UC-dev"], null).defaults).toEqual({});
    expect(oldDatabase(["UC-dev"], ["UC-dev"], "").defaults).toEqual({});
  });
});
