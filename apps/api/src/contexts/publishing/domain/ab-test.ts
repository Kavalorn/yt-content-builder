/**
 * A/B-тест назви й мініатюри — те, що про нього можна знати без YouTube.
 *
 * Сам тест іде в YouTube Studio: кнопка A/B Testing біля назви й мініатюри,
 * до трьох варіантів, глядачі бачать їх одночасно й порівну, а переможця
 * YouTube обирає за часом перегляду. API для цього немає — ні запустити тест,
 * ні прочитати підсумок. Тому звідси видно рівно дві речі, які можна вирахувати
 * з того, що видно ззовні: коли тест уже мав скінчитись і котрий із наших
 * варіантів стоїть на відео зараз.
 */

const DAY_MS = 86_400_000;

/** Тест YouTube закінчується протягом двох тижнів — так пише його довідка. */
export const TEST_DAYS = 14;

/** Коли тест, запущений у цю мить, уже мав скінчитись. */
export const resultDueAt = (launchedAt: number): number => launchedAt + TEST_DAYS * DAY_MS;

/** Скільки варіантів бере тест YouTube: головний і ще два. */
export const MAX_VARIANTS = 3;

export const LETTERS = ["A", "B", "C"] as const;

// ── мініатюра ───────────────────────────────────────────────────────────────

/**
 * Відбиток картинки — з сірої копії 17×16.
 *
 * Порівнюються сусідні пікселі в рядку: світліший лівий — одиниця. Виходить
 * 256 бітів, які тримаються за композицію кадру, а не за байти файлу: YouTube
 * віддає мініатюру своїм JPEG у 320×180, і побайтово з нашим файлом вона не
 * збігається ніколи, а відбиток — майже до біта.
 */
export const PRINT_WIDTH = 17;
export const PRINT_HEIGHT = 16;

export function printOf(gray: Uint8Array): string {
  if (gray.length < PRINT_WIDTH * PRINT_HEIGHT) {
    throw new Error(`для відбитка потрібно ${PRINT_WIDTH}×${PRINT_HEIGHT} пікселів, прийшло ${gray.length}`);
  }

  let hex = "";
  let nibble = 0;
  let bits = 0;

  for (let y = 0; y < PRINT_HEIGHT; y++) {
    for (let x = 0; x < PRINT_WIDTH - 1; x++) {
      const at = y * PRINT_WIDTH + x;
      nibble = (nibble << 1) | (gray[at]! > gray[at + 1]! ? 1 : 0);
      if (++bits === 4) {
        hex += nibble.toString(16);
        nibble = 0;
        bits = 0;
      }
    }
  }

  return hex;
}

/** Частка бітів, у яких відбитки різняться: 0 — та сама картинка, ~0,5 — чужа. */
export function printDistance(a: string, b: string): number {
  if (a.length !== b.length || a.length === 0) return 1;

  let differ = 0;
  for (let i = 0; i < a.length; i++) {
    let x = Number.parseInt(a[i]!, 16) ^ Number.parseInt(b[i]!, 16);
    while (x) {
      differ += x & 1;
      x >>= 1;
    }
  }

  return differ / (a.length * 4);
}

/**
 * Межі впізнавання — заміряні, а не вгадані.
 *
 * Шістнадцять мініатюр каналу, забрані з YouTube, відійшли від своїх файлів
 * на 0,008–0,086. Кадри одного промпта з різними зернами — найближчі двійники,
 * які тут бувають, — розходяться щонайменше на 0,14, чужі мініатюри того ж
 * стилю — на 0,28. Межа лягла між першими й другими.
 *
 * Запас потрібен на випадок, коли B і C — сусідні зерна одного промпта: тоді
 * кадр, близький до обох, не впізнається ніяким, і це чесніше за вгадування.
 */
export const SAME_PRINT = 0.12;
export const PRINT_MARGIN = 0.05;

/** Котра з мініатюр набору стоїть на відео. `null` — жодна, або не розібрати. */
export function whichThumb(live: string, prints: (string | null)[]): number | null {
  const ranked = prints
    .map((print, i) => ({ i, d: print ? printDistance(live, print) : 1 }))
    .sort((a, b) => a.d - b.d);

  const best = ranked[0];
  if (!best || best.d > SAME_PRINT) return null;

  const next = ranked[1];
  if (next && next.d - best.d < PRINT_MARGIN) return null;

  return best.i;
}

// ── назва ───────────────────────────────────────────────────────────────────

/**
 * Назва для порівняння.
 *
 * YouTube назву не переписує, але людина могла вставити її в Studio з
 * пробілом у кінці чи з іншими лапками — це та сама назва, і вважати її
 * «не з набору» було б неправдою.
 */
const plain = (title: string): string =>
  title
    .normalize("NFKC")
    .replace(/[«»„“”"]/g, '"')
    .replace(/[‘’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * Котра з назв набору стоїть на відео. `null` — жодна з них.
 *
 * Порожня назва варіанта означає «як у A» і сама по собі не шукається: інакше
 * відео з назвою A впізнавалось би ще й як B.
 */
export function whichTitle(live: string, titles: string[]): number | null {
  const wanted = plain(live);
  const found = titles.findIndex((title) => title !== "" && plain(title) === wanted);
  return found < 0 ? null : found;
}

/**
 * Назви варіантів — по одній на мініатюру, у тому самому порядку.
 *
 * Варіант — це картинка з назвою під нею, як у стрічці, тож назва стоїть на
 * місці своєї картинки. Порожня — «як у A»: варіант тестує лише мініатюру.
 * Назва, що збігається з головною, — теж порожня: це не другий варіант, а
 * той самий.
 */
export function variantTitles(main: string, extra: string[], count: number): string[] {
  const clean = (title: string) => title.replace(/\s+/g, " ").trim();
  const head = clean(main);
  return Array.from({ length: Math.max(1, count) }, (_, i) => {
    if (i === 0) return head;
    const title = clean(extra[i - 1] ?? "");
    return plain(title) === plain(head) ? "" : title;
  });
}

/** Чи тестуються назви — чи є хоч одна своя, відмінна від головної. */
export const titlesTested = (titles: string[]): boolean => titles.slice(1).some((t) => t !== "");

// ── підсумок ────────────────────────────────────────────────────────────────

/** Що видно на відео зараз: номер варіанта, або `null` — не з набору. */
export type Seen = { thumb: number | null; title: number | null };

export type Verdict = { keptThumb: number | null; keptTitle: number | null };

/**
 * Що лишилось після тесту.
 *
 * Питання поставлене саме так — «що стоїть на відео», а не «хто переміг»: API
 * не каже, чи YouTube оголосив переможця, чи тест скінчився нічиєю і лишив
 * перший варіант. Обидва випадки звідси виглядають однаково, і назвати перший
 * перемогою означало б записати в історію те, чого ніхто не бачив.
 *
 * Назви, яких не тестували (у всіх варіантів назва «як у A»), підсумку не
 * мають: тест тієї частини просто не йшов.
 */
export function verdictOf(seen: Seen, titles: string[]): Verdict {
  return {
    keptThumb: seen.thumb,
    keptTitle: titlesTested(titles) ? seen.title : null,
  };
}
