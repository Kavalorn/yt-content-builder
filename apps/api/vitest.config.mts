import { defineConfig } from "vitest/config";

/**
 * Тести доменних правил.
 *
 * Запускаються на Node — тому ж, на якому живе сервер: `better-sqlite3`
 * нативний, і під іншим рантаймом він просто не завантажиться. Вузли, які
 * ходять у базу чи в мережу, сюди не входять: їх перевіряє знімок договору
 * (`bun run contract`) на справжніх даних.
 */
export default defineConfig({
  test: {
    include: ["src/**/*.spec.ts"],
    environment: "node",
    passWithNoTests: false,
  },
});
