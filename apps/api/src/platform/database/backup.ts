import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Копія бази.
 *
 * Чому `VACUUM INTO`, а не копіювання файлу: база живе в режимі WAL, і свіжі
 * записи лежать не в `.sqlite`, а в сусідньому `.sqlite-wal`. Скопійований
 * `.sqlite` без свого wal — це стан на момент останньої контрольної точки,
 * тобто тихо застарілий; а скопійована пара «база + чужий wal» буває й гірше
 * за застарілу. `VACUUM INTO` просить саму SQLite зібрати повну копію з
 * узгодженого знімка — одним файлом, без хвостів, на робочій базі й без її
 * зупинки.
 *
 * Копія робиться двічі: руками (`bun run backup`) і сама — перед кожною новою
 * міграцією, бо саме там база змінюється незворотно.
 *
 * Копіювання тут не робиться, а замовляється: `vacuum` передає той, у кого
 * база відкрита. Сервер дає своє з'єднання (better-sqlite3), `bun run backup` —
 * своє (bun:sqlite), а тест — просту функцію, що створює файл. Тому в самому
 * файлі немає ні драйвера, ні рантайму, і він однаково правильний у всіх трьох.
 */

/** Скільки копій тримати. Одна копія — 6-7 МБ, десять — менше сотні. */
export const KEEP = 10;

/** Мітка часу місцева й без секунд: копію шукає людина, а не машина. */
function stamp(at: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}${p(at.getMonth() + 1)}${p(at.getDate())}-${p(at.getHours())}${p(at.getMinutes())}`;
}

/** Тека копій — поруч із базою, хоч би де та лежала (`YCB_DB_PATH`). */
export const backupDir = (dbPath: string): string => path.join(path.dirname(dbPath), "backups");

/** Ім'я бази без розширення: за ним же й відрізняються свої копії від чужих файлів. */
const baseName = (dbPath: string): string => path.basename(dbPath, path.extname(dbPath));

/**
 * Чи це наша копія.
 *
 * Питання не риторичне: у теці може лежати що завгодно, скопійоване туди
 * руками, а прибирання зайвого — це видалення. Тому впізнаємо лише те, що самі
 * й назвали: `<база>-20260921-1630.sqlite`, з необов'язковим номером у хвості.
 */
function isOwnBackup(dbPath: string, name: string): boolean {
  const base = baseName(dbPath);
  const suffix = ".sqlite";
  if (!name.startsWith(`${base}-`) || !name.endsWith(suffix)) return false;

  const parts = name.slice(base.length + 1, name.length - suffix.length).split("-");
  if (parts.length < 2 || parts.length > 3) return false;
  if (parts[0]?.length !== 8 || parts[1]?.length !== 4) return false;
  return parts.every((part) => part.length > 0 && [...part].every((c) => c >= "0" && c <= "9"));
}

/** Свої копії, найновіші спершу. */
function ownBackups(dbPath: string): { file: string; at: number }[] {
  const dir = backupDir(dbPath);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => isOwnBackup(dbPath, name))
    .map((name) => {
      const file = path.join(dir, name);
      return { file, at: statSync(file).mtimeMs };
    })
    .sort((a, b) => b.at - a.at);
}

/** Вільне ім'я для копії: дві копії за одну хвилину — не привід затерти першу. */
export function backupTarget(dbPath: string, at = new Date()): string {
  const dir = backupDir(dbPath);
  const head = path.join(dir, `${baseName(dbPath)}-${stamp(at)}`);
  if (!existsSync(`${head}.sqlite`)) return `${head}.sqlite`;
  for (let n = 2; ; n += 1) if (!existsSync(`${head}-${n}.sqlite`)) return `${head}-${n}.sqlite`;
}

/** Прибрати зайві копії, лишивши `keep` найновіших. Повертає видалене. */
export function pruneBackups(dbPath: string, keep = KEEP): string[] {
  const extra = ownBackups(dbPath).slice(keep);
  for (const { file } of extra) rmSync(file, { force: true });
  return extra.map((e) => e.file);
}

/** Хто вміє виконати `VACUUM INTO` на потрібній базі. */
export type Vacuum = (target: string) => void;

/**
 * Зняти копію.
 *
 * Немає бази — немає й копії: на чистій машині це не помилка, а нормальний
 * перший запуск, і мовчазний `null` тут чесніший за виняток.
 */
export function backupDatabase(
  dbPath: string,
  vacuum: Vacuum,
  opts: { keep?: number; at?: Date } = {},
): string | null {
  if (!existsSync(dbPath)) return null;

  mkdirSync(backupDir(dbPath), { recursive: true });
  const target = backupTarget(dbPath, opts.at);
  vacuum(target);
  pruneBackups(dbPath, opts.keep ?? KEEP);
  return target;
}

/** Скільки копій зараз лежить — для того, хто щойно її зробив. */
export const backupCount = (dbPath: string): number => ownBackups(dbPath).length;
