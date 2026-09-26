/** A/B-тест назви й мініатюри — те, що про нього можна знати без YouTube. */

const DAY_MS = 86_400_000;

/** Тест YouTube закінчується протягом двох тижнів — так пише його довідка. */
const TEST_DAYS = 14;

/** Скільки варіантів бере тест YouTube: головний і ще два. */
const MAX_VARIANTS = 3;

const LETTERS = ["A", "B", "C"] as const;

/** Відбиток картинки — з сірої копії 17×16. */
const PRINT_WIDTH = 17;

const PRINT_HEIGHT = 16;

/** Межі впізнавання — заміряні, а не вгадані. */
const SAME_PRINT = 0.12;

const PRINT_MARGIN = 0.05;

/** Той самий ліміт, що й у назви відео на YouTube. */
const TITLE_MAX = 100;

/** Назва для порівняння. */
const plain = (title: string): string =>
  title
    .normalize("NFKC")
    .replace(/[«»„“”"]/g, '"')
    .replace(/[‘’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Що видно на відео зараз: номер варіанта, або `null` — не з набору. */
export type Seen = { thumb: number | null; title: number | null };

export type Verdict = { keptThumb: number | null; keptTitle: number | null };

export class AbTestRules {
  static readonly TEST_DAYS = TEST_DAYS;

  /** Коли тест, запущений у цю мить, уже мав скінчитись. */
  static resultDueAt(launchedAt: number): number {
    return launchedAt + TEST_DAYS * DAY_MS;
  }

  static readonly MAX_VARIANTS = MAX_VARIANTS;

  static readonly LETTERS = LETTERS;

  static readonly PRINT_WIDTH = PRINT_WIDTH;

  static readonly PRINT_HEIGHT = PRINT_HEIGHT;

  static printOf(gray: Uint8Array): string {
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
  static printDistance(a: string, b: string): number {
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

  static readonly SAME_PRINT = SAME_PRINT;

  static readonly PRINT_MARGIN = PRINT_MARGIN;

  /** Котра з мініатюр набору стоїть на відео. `null` — жодна, або не розібрати. */
  static whichThumb(live: string, prints: (string | null)[]): number | null {
    const ranked = prints
      .map((print, i) => ({ i, d: print ? AbTestRules.printDistance(live, print) : 1 }))
      .sort((a, b) => a.d - b.d);

    const best = ranked[0];
    if (!best || best.d > SAME_PRINT) return null;

    const next = ranked[1];
    if (next && next.d - best.d < PRINT_MARGIN) return null;

    return best.i;
  }

  /**
   * Котра з назв набору стоїть на відео. `null` — жодна з них.
   *
   * Порожня назва варіанта означає «як у A» і сама по собі не шукається: інакше
   * відео з назвою A впізнавалось би ще й як B.
   */
  static whichTitle(live: string, titles: string[]): number | null {
    const wanted = plain(live);
    const found = titles.findIndex((title) => title !== "" && plain(title) === wanted);
    return found < 0 ? null : found;
  }

  /** Назви варіантів — по одній на мініатюру, у тому самому порядку. */
  static variantTitles(main: string, extra: string[], count: number): string[] {
    const clean = (title: string) => title.replace(/\s+/g, " ").trim();
    const head = clean(main);
    return Array.from({ length: Math.max(1, count) }, (_, i) => {
      if (i === 0) return head;
      const title = clean(extra[i - 1] ?? "");
      return plain(title) === plain(head) ? "" : title;
    });
  }

  /** Чи тестуються назви — чи є хоч одна своя, відмінна від головної. */
  static titlesTested(titles: string[]): boolean {
    return titles.slice(1).some((t) => t !== "");
  }

  /** Що лишилось після тесту. */
  /** Назви, переписані людиною: у A назва обов'язкова, у B і C порожня — «як у A». */
  static retitled(titles: string[], count: number): string[] | string {
    if (titles.length !== count) return `назв має бути ${count} — по одній на мініатюру`;
    if (!titles[0]?.trim()) return "у варіанта A має бути назва";
    if (titles.some((t) => t.length > TITLE_MAX)) return `назва довша за ${TITLE_MAX} символів`;
    return AbTestRules.variantTitles(titles[0], titles.slice(1), count);
  }

  /**
   * Два варіанти міняються місцями цілими — картинка разом із назвою. «Як у A»
   * спершу стає справжньою назвою A: інакше після обміну вона означала б іншу.
   */
  static swappedTitles(titles: string[], from: number, to: number): string[] {
    const full = titles.map((title, i) => (i === 0 ? title : title || titles[0]!));
    const next = AbTestRules.swapped(full, from, to);
    return AbTestRules.variantTitles(next[0]!, next.slice(1), next.length);
  }

  static swapped<T>(items: T[], from: number, to: number): T[] {
    const next = [...items];
    [next[from], next[to]] = [next[to]!, next[from]!];
    return next;
  }

  /** Куди переїхав номер варіанта після обміну. */
  static swappedIndex(index: number | null, from: number, to: number): number | null {
    if (index === from) return to;
    if (index === to) return from;
    return index;
  }

  static verdictOf(seen: Seen, titles: string[]): Verdict {
    return {
      keptThumb: seen.thumb,
      keptTitle: AbTestRules.titlesTested(titles) ? seen.title : null,
    };
  }
}
