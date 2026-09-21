/**
 * Перевірка меж: чи не зрослись контексти.
 *
 * Правил три, і кожне з них тримає одну властивість, заради якої все й
 * ділилось на контексти.
 *
 *  1. Контекст бачить сусіда лише через його `public-api`. Інакше «переписати
 *     сховище публікації» за пів року означатиме «знайти всіх, хто заглядав
 *     усередину».
 *  2. Домен не знає ні про фреймворк, ні про базу, ні про диск. Правило тут —
 *     це правило, а не запит; його можна прочитати й перевірити на око.
 *  3. Платформа не знає про контексти: вона під ними, а не між ними.
 *
 * Винятки названі поіменно — їх два, і обидва про складання, а не про логіку.
 */

import path from "node:path";

const SRC = path.resolve(import.meta.dir, "..", "apps", "api", "src");

/** Що домену знати не належить. */
const FORBIDDEN_IN_DOMAIN = [
  { test: (spec: string) => spec.startsWith("@nestjs/"), why: "фреймворк" },
  { test: (spec: string) => spec.startsWith("drizzle-orm"), why: "ORM" },
  { test: (spec: string) => spec.startsWith("better-sqlite3"), why: "драйвер бази" },
  { test: (spec: string) => spec.startsWith("node:fs"), why: "диск" },
  { test: (spec: string) => spec.startsWith("express"), why: "HTTP" },
  { test: (spec: string) => /platform\/(database|bunfile|process|ffmpeg|http)/.test(spec), why: "інфраструктура" },
  { test: (spec: string) => /\/(infrastructure|interface)\//.test(spec), why: "чужий шар" },
];

type Violation = { file: string; spec: string; rule: string };

const files: string[] = [];
for await (const entry of new Bun.Glob("**/*.ts").scan({ cwd: SRC })) {
  files.push(entry.replaceAll("\\", "/"));
}

const violations: Violation[] = [];

for (const file of files) {
  const text = await Bun.file(path.join(SRC, file)).text();
  const context = file.startsWith("contexts/") ? file.split("/")[1] : null;
  const inDomain = /^contexts\/[^/]+\/domain\//.test(file);

  for (const match of text.matchAll(/from "([^"]+)"/g)) {
    const spec = match[1]!;

    // 2. Домен: чистий від фреймворку, бази й диска.
    if (inDomain) {
      const hit = FORBIDDEN_IN_DOMAIN.find((rule) => rule.test(spec));
      if (hit) violations.push({ file, spec, rule: `домен не знає про ${hit.why}` });
    }

    if (!spec.startsWith(".")) continue;

    const target = path
      .relative(SRC, path.resolve(path.dirname(path.join(SRC, file)), spec))
      .replaceAll("\\", "/");

    // 3. Платформа — під контекстами.
    if (file.startsWith("platform/") && target.startsWith("contexts/")) {
      // Виняток: збірка схеми бази. `drizzle-kit` має бачити всі таблиці разом,
      // а лежать вони в контекстах, яким належать.
      if (file === "platform/database/schema.ts") continue;
      violations.push({ file, spec, rule: "платформа не знає про контексти" });
      continue;
    }

    if (!context || !target.startsWith("contexts/")) continue;
    const their = target.split("/")[1];
    if (their === context) continue;

    // 1. Лише публічний вхід сусіда.
    if (target.endsWith("public-api")) continue;
    // Виняток: зовнішній ключ у схемі бази посилається на чужу таблицю.
    if (target.endsWith("persistence/schema")) continue;

    violations.push({ file, spec, rule: `тільки через public-api контексту ${their}` });
  }
}

// Складання застосунку бачить модулі контекстів — це його робота.
const real = violations.filter((v) => !(v.file === "app.module.ts"));

for (const v of real) console.log(`${v.file}\n    → ${v.spec}\n    ${v.rule}`);

console.log(
  real.length === 0
    ? `межі цілі: перевірено ${files.length} файлів`
    : `\nпорушень: ${real.length}`,
);

process.exit(real.length ? 1 : 0);
