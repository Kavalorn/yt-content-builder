import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

/**
 * Тести доменних правил і договору API.
 *
 * Запускаються на Node — тому ж, на якому живе сервер: `better-sqlite3`
 * нативний, і під іншим рантаймом він просто не завантажиться.
 *
 * SWC тут не для швидкості, а через декоратори: Nest дізнається, що кому
 * підставити в конструктор, із метаданих, які вміє лишати тільки він
 * (`decoratorMetadata`). Без цього `test/contract.spec.ts` не підняв би
 * застосунок, а збірка й тест читали б код по-різному.
 */
export default defineConfig({
  plugins: [
    swc.vite({
      module: { type: "es6" },
      jsc: {
        target: "es2023",
        parser: { syntax: "typescript", decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
      },
    }),
  ],
  test: {
    include: ["src/**/*.spec.ts", "test/**/*.spec.ts"],
    setupFiles: ["test/setup.ts"],
    environment: "node",
    passWithNoTests: false,
  },
});
