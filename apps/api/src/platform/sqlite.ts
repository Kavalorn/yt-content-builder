import BetterSqlite3 from "better-sqlite3";

/**
 * `bun:sqlite` на Node.
 *
 * Перенесений код звертається до бази в стилі Bun: `db.query(sql)` з кешем
 * готових виразів, `get()`, який на порожній вибірці дає `null`, і зв'язування
 * `true`/`false` без зайвих питань. `better-sqlite3` поводиться інакше в трьох
 * дрібницях — `prepare` без кешу, `undefined` замість `null`, і виняток на
 * будь-якому булевому значенні, — і кожна з них інакше означала б правку в
 * півсотні місць у db.ts, trends/store.ts, news/store.ts і quota.ts.
 *
 * Тому різниця схована тут, а виклики лишаються такими, якими були. Шар
 * тимчасовий: коли контексти переїдуть на репозиторії Drizzle, він зникне
 * разом із останнім сирим запитом.
 */

type Row = Record<string, unknown>;

/** Bun приймає булеве значення і `undefined`; SQLite — ні. */
function bind(args: unknown[]): unknown[] {
  return args.map((value) => {
    if (typeof value === "boolean") return value ? 1 : 0;
    if (value === undefined) return null;
    return value;
  });
}

export type RunResult = { changes: number; lastInsertRowid: number | bigint };

export class Statement<R = Row, P extends unknown[] = unknown[]> {
  constructor(private readonly stmt: BetterSqlite3.Statement) {}

  all(...params: P): R[] {
    return this.stmt.all(...(bind(params) as never[])) as R[];
  }

  /** `null`, а не `undefined`: саме так відповідає `bun:sqlite`. */
  get(...params: P): R | null {
    return (this.stmt.get(...(bind(params) as never[])) as R | undefined) ?? null;
  }

  run(...params: P): RunResult {
    const info = this.stmt.run(...(bind(params) as never[]));
    return { changes: info.changes, lastInsertRowid: info.lastInsertRowid };
  }
}

export class Database {
  readonly raw: BetterSqlite3.Database;
  private readonly cache = new Map<string, Statement<never, never[]>>();

  /**
   * Приймає або шлях до файлу, або вже відкрите з'єднання.
   *
   * Друге — звичайний випадок: з'єднання на процес одне, і належить воно
   * `platform/database`, а ця обгортка лише показує його в тому вигляді, до
   * якого звик перенесений код.
   */
  constructor(
    source: string | BetterSqlite3.Database,
    options?: { create?: boolean; readonly?: boolean },
  ) {
    this.raw =
      typeof source === "string"
        ? new BetterSqlite3(source, { readonly: options?.readonly ?? false })
        : source;
  }

  /**
   * Готовий вираз із кешем за текстом запиту — як у Bun.
   *
   * Без кешу кожен `db.query(...)` у циклі (а в `backfillSteps` їх стільки,
   * скільки задач × кроків) заново компілював би той самий SQL.
   */
  query<R = Row, P extends unknown[] = unknown[]>(sql: string): Statement<R, P> {
    const hit = this.cache.get(sql);
    if (hit) return hit as unknown as Statement<R, P>;
    const made = new Statement<R, P>(this.raw.prepare(sql));
    this.cache.set(sql, made as unknown as Statement<never, never[]>);
    return made;
  }

  prepare<R = Row, P extends unknown[] = unknown[]>(sql: string): Statement<R, P> {
    return this.query<R, P>(sql);
  }

  exec(sql: string): void {
    this.raw.exec(sql);
  }

  transaction<A extends unknown[], T>(fn: (...args: A) => T): (...args: A) => T {
    return this.raw.transaction(fn) as unknown as (...args: A) => T;
  }

  close(): void {
    this.raw.close();
  }
}
