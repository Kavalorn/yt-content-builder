import "reflect-metadata";
import type { AddressInfo } from "node:net";
import type { Database as Sqlite } from "better-sqlite3";
import express from "express";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";

/**
 * Застосунок у тесті: справжній Nest, справжній HTTP, порожня база.
 *
 * Єдиною перевіркою договору досі був `scripts/contract.ts` — він питає живий
 * сервер на живих даних. Це чесно, але залежить і від того, що хтось не забуде
 * його запустити, і від того, що за ніч не змінилось у трендах. Тут те саме
 * питається автоматично: база створюється з міграцій у тимчасовій теці,
 * засівається фікстурою, час заморожений (див. `setup.ts`), фон вимкнений.
 *
 * Підняття повторює `main.ts` рядок у рядок — межа тіла, вимкнений ETag,
 * власний фільтр помилок. Інакше перевірявся б не той сервер, що працює.
 */

export type Api = {
  /** Запит як у `scripts/contract.ts`: статус і тіло, розібране як JSON. */
  ask(target: string): Promise<{ status: number; body: unknown }>;
  /** Те саме, але з тілом: перевірки відмов живуть на POST і PATCH. */
  send(
    method: "POST" | "PATCH" | "PUT" | "DELETE",
    target: string,
    body?: unknown,
  ): Promise<{ status: number; body: unknown }>;
  base: string;
  sqlite: Sqlite;
  /** Провайдер застосунку — для перевірок нижче за маршрути. */
  get<T>(token: abstract new (...args: never[]) => T): T;
  close(): Promise<void>;
};

/** Відповідь як у `scripts/contract.ts`: статус і тіло, розібране як JSON. */
async function read(res: Response): Promise<{ status: number; body: unknown }> {
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    /* не JSON — лишаємо рядком, це теж частина договору */
  }
  return { status: res.status, body };
}

/** Засів робиться до підняття модулів: ті читають базу вже під час завантаження. */
export type Seed = (sqlite: Sqlite) => void | Promise<void>;

/**
 * Перевірка, яку хочеться мати лише один раз.
 *
 * Без `setup.ts` модулі відкрили б робочу базу, і фікстура пішла б у неї —
 * мовчки, бо схема там та сама. Тому краще впасти з поясненням.
 */
function tempDbPath(): string {
  const dbPath = process.env.YCB_DB_PATH;
  if (!dbPath || !dbPath.includes("ycb-test-")) {
    throw new Error(
      "тест дивиться не в тимчасову базу — не виконався test/setup.ts (vitest.config.mts, setupFiles)",
    );
  }
  return dbPath;
}

/**
 * База з міграціями й фікстурою — без HTTP.
 *
 * Для правил, які живуть нижче за маршрути: черга, репозиторії, догони. Nest
 * їм ні до чого, а секунда на підняття — до чого.
 */
export async function prepareDb(seed?: Seed): Promise<Sqlite> {
  tempDbPath();

  const { runMigrations } = await import("../src/platform/database/migrate");
  runMigrations();

  const { sqlite } = await import("../src/platform/database/connection");
  await seed?.(sqlite);
  return sqlite;
}

/** Підміна провайдера Nest: так тест ставить підставну модель замість справжнього `claude`. */
export type ProviderOverride = { provide: unknown; useValue: unknown };

export async function startApi(seed?: Seed, overrides: ProviderOverride[] = []): Promise<Api> {
  const sqlite = await prepareDb(seed);

  const { AppModule } = await import("../src/app.module");
  const builder = Test.createTestingModule({ imports: [AppModule] });
  for (const { provide, useValue } of overrides) builder.overrideProvider(provide).useValue(useValue);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false, logger: false });

  app.use(
    express.json({
      limit: "128mb",
      type: (req) => !String(req.headers["content-type"] ?? "").includes("multipart/form-data"),
    }),
  );
  const instance = app.getHttpAdapter().getInstance();
  instance.set("etag", false);
  instance.disable("x-powered-by");

  // Порт 0 — щоб файли тестів могли йти поруч і не битись за 4320.
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;

  return {
    base,
    sqlite,
    get: (token) => app.get(token, { strict: false }),
    async ask(target) {
      return read(await fetch(base + target, { redirect: "manual" }));
    },
    async send(method, target, body) {
      return read(
        await fetch(base + target, {
          method,
          redirect: "manual",
          headers: body === undefined ? undefined : { "content-type": "application/json" },
          body: body === undefined ? undefined : JSON.stringify(body),
        }),
      );
    },
    async close() {
      await app.close();
      sqlite.close();
    },
  };
}
