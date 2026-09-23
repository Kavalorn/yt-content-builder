import { readdir } from "node:fs/promises";
import path from "node:path";
import { ttsProject } from "../../../platform/config";
import { knownAppRoots } from "./video-apps";
import { patchJob, type Job } from "../infrastructure/persistence/jobs.repository";
import { slugify, pascalCase, videoDirName } from "../domain/naming";

/**
 * Імена, які треба десь узяти й десь запам'ятати.
 *
 * Самі правила — у домені: як із назви виходить `slug`, як із нього — ім'я
 * композиції. Тут же те, що ці правила застосовує: номер наступного відео
 * читається з диска, а обране ім'я лягає в задачу, бо змінюватись воно більше
 * не має.
 */

/**
 * Іменування нового відео.
 *
 * У my-video прижилась схема `base_assets/yt-video-<N>`, і той самий `<N>` іде
 * назвою проєкту в qwen3-tts. Номер шукається одразу в обох місцях: тека з
 * ассетами могла бути прибрана, а проєкт озвучки лишитись, і повторно зайняти
 * зайнятий номер означало б затерти чужі чанки.
 */

async function maxVideoNo(dir: string): Promise<number> {
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return 0;
  }

  let max = 0;
  for (const name of entries) {
    const m = /^yt-video-(\d+)$/.exec(name);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max;
}

/**
 * Номер наступного відео — один ряд на всі аппи.
 *
 * Аппи в каналів різні, а проєкт озвучки один на всіх: `yt-video-<N>` там і є
 * ім'я теки з чанками. Нумерувати кожну аппу окремо означало б, що друге відео
 * нового каналу затре чанки другого відео першого — тому номер шукається в
 * усіх аппах разом і в самій озвучці.
 */
export async function nextVideoNo(): Promise<number> {
  const found = await Promise.all([
    ...knownAppRoots().map((root) => maxVideoNo(path.join(root, "base_assets"))),
    maxVideoNo(ttsProject.outputProjects),
  ]);
  return Math.max(0, ...found) + 1;
}

/**
 * Ім'я задачі на диску — завести, якщо його ще немає.
 *
 * `slug` заводив крок сценарію, і з цього виходило, що до першого прогону в
 * задачі немає імені — а отже, немає й теки, куди покласти файл. Мініатюру ж
 * приносять наперед: вона буває намальована ще до того, як написано текст, і
 * чекати заради теки годину озвучки безглуздо.
 *
 * Заводити його раніше безпечно: ім'я рахується з назви, а назву після
 * створення ніхто не міняє — маршруту для цього немає. Крок сценарію, дійшовши,
 * побачить готовий slug і не чіпатиме його.
 *
 * `fallback` потрібен для назв, у яких не лишається жодної латинської літери:
 * `slugify` такі стирає в порожній рядок. Крок сценарію передає туди
 * `yt-video-<N>`, а хто номера ще не має — нічого, і тоді ім'я робиться з
 * ідентифікатора задачі.
 */
export function ensureSlug(job: Job, fallback?: string): string {
  if (job.slug) return job.slug;

  const slug = slugify(job.title) || fallback || `job-${job.id.slice(0, 8)}`;
  const compositionId = pascalCase(slug);

  patchJob(job.id, { slug, composition_id: compositionId });
  // Рядок задачі в пам'яті теж має знати нове ім'я: той, хто нас покликав,
  // працює саме з ним, а не перечитує базу.
  job.slug = slug;
  job.composition_id = compositionId;

  return slug;
}
