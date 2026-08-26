import { segments } from "../trends/phrases";

/**
 * Чи вже зняли про це відео.
 *
 * Це найважливіша частина всієї стрічки й водночас та, де перша спроба
 * провалилась. Задум був простий: звірити слова новини зі словами назв відео
 * в ніші. Замір на реальних даних дав НУЛЬ збігів із дванадцяти — і причина
 * структурна, а не в порозі.
 *
 * Назви на YouTube навмисно не називають предмет: «Did Anthropic just kill the
 * indie hacker...?». Заголовки новин — навпаки: «Judge approves $1.5B Anthropic
 * settlement». Спільних слів між ними майже не буває за побудовою, і вимога
 * «хоча б два спільні» відсіює геть усе.
 *
 * Працює інше, і це теж перевірено: РІДКІСНІ слова. «deepseek» знайшов свою
 * новину за вісім днів до відео, «math» — за чотири. А «new», «model», «deep»,
 * «life» дали суцільне сміття: під «Meta's new model» підвернулась історія
 * «Don't be a meat proxy» — просто тому, що там теж є слово «meta».
 *
 * Тому рідкісність рахується, а не вгадується: слово вважається промовистим,
 * якщо воно трапляється менш ніж у двадцятій частині всіх назв, які ми бачили.
 * Назви продуктів і компаній таким чином проходять, а загальні слова — ні, і
 * список не треба вести руками.
 */

/** Слово промовисте, якщо трапляється рідше, ніж у цій частці назв. */
const RARE_SHARE = 0.05;

/** На малому корпусі частка ще нічого не означає — тримаємо нижню межу. */
const RARE_MIN = 3;

export type Lexicon = {
  /** У скількох назвах трапилось слово. */
  df: Map<string, number>;
  docs: number;
  /** Межа, нижче якої слово вважається промовистим. */
  threshold: number;
};

const tokensOf = (title: string): Set<string> => new Set(segments(title).flat());

/**
 * Рідкісність рахується по ВСЬОМУ, що ми бачили: і новинах, і назвах відео.
 *
 * Спільний корпус тут не дрібниця. Якби рахували лише по новинах, слово
 * «claude» у ніші про ШІ виглядало б рідкісним — а воно там у кожному другому
 * відео, і збіг по ньому нічого не означає.
 */
export function lexicon(titles: string[]): Lexicon {
  const df = new Map<string, number>();

  for (const title of titles) {
    for (const token of tokensOf(title)) df.set(token, (df.get(token) ?? 0) + 1);
  }

  return {
    df,
    docs: titles.length,
    threshold: Math.max(RARE_MIN, titles.length * RARE_SHARE),
  };
}

/** Промовисті слова назви — ті, за якими взагалі має сенс шукати збіг. */
export function rareTokens(title: string, lex: Lexicon): string[] {
  return [...tokensOf(title)].filter((token) => (lex.df.get(token) ?? 0) <= lex.threshold);
}

export type Video = {
  id: string;
  title: string;
  url: string;
  channelTitle: string;
  publishedAt: number;
};

export type Coverage = {
  /** Відео ніші, які схоже що про це саме. */
  videos: (Video & { shared: string[] })[];
  /** Слова, за якими знайшлось. Порожньо — не знайшлось нічого. */
  matched: string[];
  /**
   * За скільки днів новина випередила перше відео.
   *
   * Саме те число, заради якого все це й будувалося, і воно міряється, а не
   * обіцяється: за місяць спостережень буде видно справжнє випередження для
   * цієї ніші, а не вибірка з восьми роликів.
   */
  leadDays: number | null;
};

/**
 * Відео, яке вийшло РАНІШЕ за новину, не може бути про неї.
 *
 * Півдоби поблажливості: час новини — це коли вона дійшла до джерела, а не
 * коли сталась подія, тож ролик, знятий того ж ранку, має право стояти трохи
 * попереду.
 */
const SLACK_MS = 12 * 3_600_000;

export function coverage(
  story: { title: string; publishedAt: number },
  videos: Video[],
  lex: Lexicon,
): Coverage {
  const rare = rareTokens(story.title, lex);
  if (rare.length === 0) return { videos: [], matched: [], leadDays: null };

  const rareSet = new Set(rare);
  const found: (Video & { shared: string[] })[] = [];

  for (const video of videos) {
    if (video.publishedAt < story.publishedAt - SLACK_MS) continue;

    const shared = [...tokensOf(video.title)].filter((token) => rareSet.has(token));
    if (shared.length > 0) found.push({ ...video, shared });
  }

  found.sort((a, b) => a.publishedAt - b.publishedAt);

  const first = found[0];

  return {
    videos: found,
    matched: [...new Set(found.flatMap((v) => v.shared))],
    leadDays: first ? (first.publishedAt - story.publishedAt) / 86_400_000 : null,
  };
}

/** Чи варто ще братись за тему. */
export type CoverageStatus = "open" | "starting" | "covered";

export const statusOf = (videos: number): CoverageStatus =>
  videos === 0 ? "open" : videos <= 2 ? "starting" : "covered";
