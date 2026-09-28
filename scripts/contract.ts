/**
 * Знімок договору API — і звірка з ним.
 *
 * Сервер даних переписувався з Bun на Nest із однією обіцянкою: відповіді не
 * змінюються. Перевіряли це порівнянням двох живих серверів, поки старий ще
 * був. Далі буде розбір на контексти, і кожен переїзд — це та сама обіцянка,
 * тільки звірятись уже нема з ким. Тому знімок зберігається у файл.
 *
 *   bun run contract record   — записати, як сервер відповідає зараз
 *   bun run contract check    — порівняти з записаним
 *
 * Сервер має бути піднятий з `YCB_NO_WORKERS=1`: інакше знімок підніме чергу й
 * піде в мережу за трендами.
 *
 * Дошки трендів і новин рахуються за вікном у днях, тож між знімком і звіркою
 * з них може випасти відео чи новина — тоді розбіжність буде в кількостях і в
 * хвості списку. Це вік даних, а не регресія: якщо знімок старший за годину,
 * простіше перезняти його й звірити заново.
 */

import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const config = (await Bun.file(path.join(ROOT, "config.json")).json()) as {
  port: number;
  api?: { port: number };
};

const BASE = process.env.API_URL ?? `http://127.0.0.1:${config.api?.port ?? 4320}`;
const FILE = process.argv[3] ?? path.join(ROOT, "scripts", ".contract.json");
const MODE = process.argv[2] ?? "check";

/**
 * Поля, що міняються самі по собі.
 *
 * Це не послаблення перевірки, а її умова: вік новини в годинах чи перегляди
 * за годину рахуються від `Date.now()` і в двох послідовних запитах різні.
 */
const VOLATILE = new Set([
  "now",
  "etaAt",
  "startsInSec",
  "ranMs",
  "leftSec",
  "totalLeftSec",
  "resetAt",
  "services",
  "startedAt",
  "updated_at",
  "workedMs",
  "estimateSec",
  "ageHours",
  "vph",
  "rising",
  "heat",
  "growth",
  // «Свіжих» у джерела — це підрахунок за вікном у годинах: новина просто
  // випадає з нього, поки ми дивимось.
  "fresh",
  // Лічильники дошки — те саме вікно. Самі рядки при цьому звіряються повністю,
  // тож підрахунок нічого не додав би до перевірки.
  "counts",
  // Фон дочитує ряди інтересу, коли настала черга, — і саме тоді ж хтось питає.
  "refreshing",
]);

function strip(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strip);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (VOLATILE.has(k)) continue;
      out[k] = strip(v);
    }
    return out;
  }
  return value;
}

async function ask(target: string) {
  const res = await fetch(BASE + target, { redirect: "manual" });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {}
  return { status: res.status, body: strip(body) };
}

const jobs = (await (await fetch(`${BASE}/api/jobs`)).json()) as { id: string }[];
const job = jobs[0]?.id;

const PATHS = [
  "/api/health",
  "/api/pulse",
  "/api/defaults",
  "/api/settings",
  "/api/stats",
  "/api/stats?targetSec=600&musicMode=generate",
  "/api/voices",
  "/api/tracks",
  "/api/tracks?needed=120",
  "/api/tracks/pool",
  "/api/tracks/bench",
  "/api/thumbs/refs",
  "/api/youtube",
  "/api/youtube/quota",
  "/api/trends",
  "/api/trends?days=30&sort=views&limit=5",
  "/api/trends/channels",
  "/api/news",
  "/api/news?days=7&status=open&limit=5",
  "/api/news/sources",
  "/api/interest",
  "/api/interest?weeks=13",
  "/api/drafts",
  "/api/jobs",
  "/api/studio",
  // Відмови — теж договір: інтерфейс показує саме ці тексти.
  "/api/nope",
  "/api/jobs/no-such-job",
  "/api/drafts/no-such-draft",
  "/api/file",
  "/api/file?path=C:%5CWindows%5Csystem.ini",
  "/api/sessions/unknown-session",
  ...(job
    ? [
        `/api/jobs/${job}`,
        `/api/jobs/${job}/profiles`,
        `/api/jobs/${job}/calls`,
        `/api/jobs/${job}/purge`,
        `/api/jobs/${job}/live`,
      ]
    : []),
];

const fresh: Record<string, unknown> = {};
for (const target of PATHS) fresh[target] = await ask(target);

if (MODE === "record") {
  await Bun.write(FILE, JSON.stringify(fresh, null, 1));
  console.log(`записано ${PATHS.length} відповідей → ${FILE}`);
  process.exit(0);
}

const saved = (await Bun.file(FILE)
  .json()
  .catch(() => null)) as Record<string, unknown> | null;

if (!saved) {
  console.error(`немає знімка ${FILE} — спершу \`bun run contract record\``);
  process.exit(1);
}

let bad = 0;
for (const target of PATHS) {
  const was = JSON.stringify(saved[target]);
  const now = JSON.stringify(fresh[target]);
  if (was === now) continue;

  bad++;
  console.log(`РІЗНЯ ${target}`);
  console.log(`  було: ${was?.slice(0, 300)}`);
  console.log(`  стало: ${now.slice(0, 300)}`);
}

console.log(`\nперевірено ${PATHS.length}, розбіжностей ${bad}`);
process.exit(bad ? 1 : 0);
