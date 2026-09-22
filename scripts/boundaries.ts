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
 *  4. Кожен файл контексту лежить в одному з чотирьох шарів. Без цього правила
 *     шари заводяться самі собою: у розвідки півтора десятка файлів жили просто
 *     в `trends/` і `news/`, і жодна перевірка про це не казала.
 *  5. Інтерфейс: шари FSD дивляться лише вниз — `views` → `widgets` →
 *     `features` → `entities` → `shared`. Імпорт угору означає, що спільне
 *     раптом знає про конкретний екран.
 *  6. Сторінка в `app/`, яка бере щось із цих шарів, — клієнтська. Весь
 *     інтерфейс тут працює в браузері (Radix, сховища, живі дані), і серверний
 *     компонент з такими імпортами не збереться. Помилка вилазить аж на збірці
 *     Next і виглядає як стіна трасувань — дешевше спитати про це тут.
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
  { test: (spec: string) => /platform\/(database|files|process|ffmpeg|http|logging)/.test(spec), why: "інфраструктура" },
  { test: (spec: string) => spec.startsWith("@earendil-works/"), why: "чужий SDK" },
  { test: (spec: string) => /\/(infrastructure|interface)\//.test(spec), why: "чужий шар" },
];

type Violation = { file: string; spec: string; rule: string };

/** Чотири шари контексту — і те, що має право лежати поруч із ними. */
const LAYERS = ["domain", "application", "infrastructure", "interface"];
const CONTEXT_ROOT_FILES = ["public-api.ts", "deps.ts"];

/** Шари інтерфейсу, зверху вниз: кожен бачить лише те, що нижче. */
const WEB_LAYERS = ["views", "widgets", "features", "entities", "shared"];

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

// 4. Файл контексту — в одному з чотирьох шарів.
for (const file of files) {
  if (!file.startsWith("contexts/")) continue;
  const [, , third] = file.split("/");
  if (third === undefined) continue;

  const name = file.split("/").pop()!;
  if (LAYERS.includes(third)) continue;
  if (CONTEXT_ROOT_FILES.includes(name) || name.endsWith(".module.ts")) continue;

  violations.push({ file, spec: third, rule: "файл контексту має лежати в одному з чотирьох шарів" });
}

// 5. Інтерфейс: шари FSD дивляться лише вниз.
const WEB = path.resolve(import.meta.dir, "..", "apps", "web", "src");
const webFiles: string[] = [];
for await (const entry of new Bun.Glob("**/*.{ts,tsx}").scan({ cwd: WEB })) {
  webFiles.push(entry.replaceAll("\\", "/"));
}

for (const file of webFiles) {
  const layer = file.split("/")[0]!;
  const rank = WEB_LAYERS.indexOf(layer);
  if (rank < 0) continue;

  const text = await Bun.file(path.join(WEB, file)).text();
  for (const match of text.matchAll(/from "@\/(\w+)/g)) {
    const theirRank = WEB_LAYERS.indexOf(match[1]!);
    if (theirRank < 0 || theirRank >= rank) continue;
    violations.push({
      file: `apps/web/src/${file}`,
      spec: `@/${match[1]}`,
      rule: `шар ${layer} не дивиться вгору, на ${match[1]}`,
    });
  }
}

// 6. Сторінки в `app/` беруть шари інтерфейсу лише як клієнтські.
const APP = path.resolve(import.meta.dir, "..", "apps", "web", "app");
const appFiles: string[] = [];
for await (const entry of new Bun.Glob("**/*.tsx").scan({ cwd: APP })) {
  appFiles.push(entry.replaceAll("\\", "/"));
}

for (const file of appFiles) {
  const text = await Bun.file(path.join(APP, file)).text();
  if (text.trimStart().startsWith('"use client"')) continue;

  const match = text.match(/from "@\/(views|widgets|features|entities|shared)/);
  if (!match) continue;

  violations.push({
    file: `apps/web/app/${file}`,
    spec: `@/${match[1]}`,
    rule: "сторінка з шарами інтерфейсу має починатися з 'use client'",
  });
}

// Складання застосунку бачить модулі контекстів — це його робота.
const real = violations.filter((v) => !(v.file === "app.module.ts"));

for (const v of real) console.log(`${v.file}\n    → ${v.spec}\n    ${v.rule}`);

console.log(
  real.length === 0
    ? `межі цілі: перевірено ${files.length + webFiles.length + appFiles.length} файлів`
    : `\nпорушень: ${real.length}`,
);

process.exit(real.length ? 1 : 0);
