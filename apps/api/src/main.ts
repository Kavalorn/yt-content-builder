import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import express from "express";
import { config } from "./platform/config";
import { runMigrations } from "./platform/database/migrate";

/** Порт API. Інтерфейс тримає 4321, тож сервер даних стоїть поруч. */
const PORT = Number(process.env.API_PORT ?? config.api?.port ?? 4320);

/** Тільки свій комп'ютер: назовні дивиться web, і він же роздає `/api`. */
const HOST = process.env.API_HOST ?? "127.0.0.1";

async function bootstrap(): Promise<void> {
  /*
   * Схема — до першого запиту.
   *
   * Модулі застосунку читають базу вже під час завантаження (догін кроків на
   * живих задачах), тому міграції мають пройти раніше, ніж Nest побачить
   * контролери. Звідси й відкладений імпорт.
   */
  runMigrations();
  const { AppModule } = await import("./app.module");

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    // Тіло помилок складає власний фільтр, а логер Nest лишається як є.
    bodyParser: false,
  });

  /*
   * Тіло запиту розбирається незалежно від заголовка типу.
   *
   * Клієнт не завжди ставить `content-type: application/json` — Bun розбирав
   * тіло без питань, і маршрути на це розраховують. Виняток — форми з
   * картинками: їх читає multer, і чіпати їх тут не можна.
   *
   * Розмір: у Bun межа була 128 МБ, в Express — сто кілобайтів. Своя мініатюра
   * важить більше за них, а власний сценарій двадцятихвилинного відео — теж.
   */
  app.use(
    express.json({
      limit: "128mb",
      type: (req) => !String(req.headers["content-type"] ?? "").includes("multipart/form-data"),
    }),
  );

  const instance = app.getHttpAdapter().getInstance();
  // Слабкий ETag Express почав би відповідати 304 на JSON, який вкладка
  // перепитує щодві секунди, — і пульс застигав би на першому знімку.
  instance.set("etag", false);
  instance.disable("x-powered-by");

  app.enableShutdownHooks();

  const server = await app.listen(PORT, HOST);

  /*
   * Часу на відповідь не обмежуємо.
   *
   * У Node запит без відповіді рветься через п'ять хвилин. Тут стільки триває
   * звичайна робота: стрічка подій задачі живе годинами, а виклик моделі для
   * опису відео — до десяти хвилин.
   */
  server.requestTimeout = 0;
  server.headersTimeout = 0;
  server.setTimeout(0);

  console.log(`yt-content-builder api → http://${HOST}:${PORT}`);
}

void bootstrap();
