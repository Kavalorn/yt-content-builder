import path from "node:path";
import { defineConfig } from "drizzle-kit";

/**
 * Схема знімається з бази, яка вже є, а не навпаки.
 *
 * У ній шістнадцять відео, історія обходів і журнали прогонів за місяці — усе
 * це переїзду на Drizzle не помічає. Тому перша міграція описує те, що вже
 * лежить на диску, і на робочій базі лише позначається застосованою.
 */
const ROOT = path.resolve(__dirname, "..", "..");

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/platform/database/schema.ts",
  out: "./src/platform/database/migrations",
  dbCredentials: { url: path.join(ROOT, "yt-content-builder.sqlite") },
  casing: "snake_case",
});
