import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { contractFixture } from "./fixtures/contract";
import { startApi, type Api } from "./harness";

/**
 * Договір API — автоматично.
 *
 * Той самий перелік, що в `scripts/contract.ts`, але без живого сервера й без
 * живої бази: застосунок піднімається тут, дані засіваються фікстурою, час
 * заморожений. Тому ці знімки не старіють і не залежать від того, що вночі
 * приїхало в тренди.
 *
 * Сюди свідомо не входять маршрути, які читають диск машини (`/api/voices`,
 * `/api/tracks`, `/api/thumbs/*`): їхні відповіді залежать від того, скільки
 * файлів лежить у теках сервісів, тож знімок був би знімком цього комп'ютера.
 * Їх перевіряє `scripts/contract.ts` на справжніх даних.
 *
 * Знімок оновлюється `bun run test -- -u` — але тільки після того, як зміна
 * відповіді визнана навмисною.
 */

/**
 * Те, що залежить не від коду, а від машини.
 *
 * `services` — це справжня перевірка портів Python-сервісів: коли вони підняті
 * сусіднім сервером, відповідь інша, і знімок ловив би не регресію, а те, що
 * зараз крутиться на комп'ютері. Шляхи ж різняться від теки до теки.
 */
const MACHINE = new Set(["services"]);

/**
 * Каталог моделей — не договір, а вміст чужого пакета.
 *
 * У ньому чотири сотні моделей OpenRouter, і оновлення pi міняло б знімок
 * цілком, нічого не кажучи про наш код. Тому в знімку лишається те, що
 * справді є договором: скільки моделей від кожного провайдера прийшло і чи
 * розмічені вони як безкоштовні. `providers.ready` залежить від того, чи
 * лежить на цій машині ключ, — теж не наша справа.
 */
function summarize(models: unknown): unknown {
  if (!Array.isArray(models)) return models;
  const counts: Record<string, { моделей: number; безкоштовних: number }> = {};
  for (const raw of models) {
    const m = raw as { provider: string; free: boolean };
    const row = (counts[m.provider] ??= { моделей: 0, безкоштовних: 0 });
    row.моделей += 1;
    if (m.free) row.безкоштовних += 1;
  }
  return counts;
}

/** Корінь репозиторію: vitest працює з `apps/api`. */
const ROOT = path.resolve(process.cwd(), "..", "..");

/** Тимчасова тека секретів тесту (`setup.ts`) — у роботі це `<репозиторій>/.secrets`. */
const SECRETS = process.env.YCB_SECRETS_DIR;

function mask(value: unknown): unknown {
  if (typeof value === "string") {
    const masked = (SECRETS ? value.split(SECRETS).join("<репозиторій>/.secrets") : value)
      .split(ROOT)
      .join("<репозиторій>");
    // Шлях у знімку — з прямими скісними: той самий знімок і на Windows, і на Linux.
    return masked.includes("<репозиторій>") ? masked.replace(/\\/g, "/") : masked;
  }
  if (Array.isArray(value)) return value.map(mask);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => {
        if (MACHINE.has(key)) return [key, "<залежить від машини>"];
        if (key === "models") return [key, summarize(inner)];
        if (key === "providers" && Array.isArray(inner)) {
          return [
            key,
            inner.map((raw) => {
              const p = raw as { id: string; title: string; needsKey: boolean };
              // Чи є ключ і звідки він — властивість машини, а не договору.
              // Форма рядка лишається під наглядом: поля на місці.
              return {
                id: p.id,
                title: p.title,
                ready: "<залежить від машини>",
                note: "<залежить від машини>",
                key: "<залежить від машини>",
                fromEnv: "<залежить від машини>",
                needsKey: p.needsKey,
              };
            }),
          ];
        }
        return [key, mask(inner)];
      }),
    );
  }
  return value;
}

let api: Api;

beforeAll(async () => {
  api = await startApi(contractFixture);
}, 60_000);

afterAll(async () => {
  await api?.close();
});

/** Читання, яке залежить лише від бази. */
const READS = [
  "/api/health",
  "/api/pulse",
  "/api/defaults",
  "/api/settings",
  "/api/stats",
  "/api/stats?targetSec=600&musicMode=generate",
  "/api/youtube",
  "/api/youtube/quota",
  "/api/trends",
  "/api/trends?days=30&sort=views&limit=5",
  "/api/trends/channels",
  "/api/news",
  "/api/news?days=7&limit=5",
  "/api/news/sources",
  "/api/inbox",
  "/api/telegram",
  "/api/interest",
  "/api/interest?weeks=13",
  "/api/drafts",
  "/api/jobs",
  "/api/studio",
];

/** Відмови — теж договір: інтерфейс показує саме ці тексти й коди. */
const REFUSALS = [
  "/api/nope",
  "/api/jobs/no-such-job",
  "/api/drafts/no-such-draft",
  "/api/file",
  "/api/file?path=C:%5CWindows%5Csystem.ini",
  "/api/sessions/unknown-session",
];

/** Задача зблизька — у двох станах, які фікстура й засіває. */
const JOB_VIEWS = ["job-paused", "job-rendered"].flatMap((id) => [
  `/api/jobs/${id}`,
  `/api/jobs/${id}/profiles`,
  `/api/jobs/${id}/calls`,
  `/api/jobs/${id}/live`,
]);

describe("договір API", () => {
  for (const target of [...READS, ...REFUSALS, ...JOB_VIEWS]) {
    it(target, async () => {
      const { status, body } = await api.ask(target);
      expect({ status, body: mask(body) }).toMatchSnapshot();
    });
  }
});
