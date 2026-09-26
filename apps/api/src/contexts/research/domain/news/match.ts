import { TitleWords } from "../words";

/** Чи вже зняли про це відео. */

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
  /** За скільки днів новина випередила перше відео. */
  leadDays: number | null;
};

/** Відео, яке вийшло РАНІШЕ за новину, не може бути про неї. */
const SLACK_MS = 12 * 3_600_000;

/** Чи варто ще братись за тему. */
export type CoverageStatus = "open" | "starting" | "covered";

export class NewsCoverage {
  /** Рідкісність рахується по ВСЬОМУ, що ми бачили: і новинах, і назвах відео. */
  static lexicon(titles: string[]): Lexicon {
    const df = new Map<string, number>();

    for (const title of titles) {
      for (const token of TitleWords.of(title)) df.set(token, (df.get(token) ?? 0) + 1);
    }

    return {
      df,
      docs: titles.length,
      threshold: Math.max(RARE_MIN, titles.length * RARE_SHARE),
    };
  }

  /** Промовисті слова назви — ті, за якими взагалі має сенс шукати збіг. */
  static rareTokens(title: string, lex: Lexicon): string[] {
    return [...TitleWords.of(title)].filter((token) => (lex.df.get(token) ?? 0) <= lex.threshold);
  }

  static coverage(
    story: { title: string; publishedAt: number },
    videos: Video[],
    lex: Lexicon,
  ): Coverage {
    const rare = NewsCoverage.rareTokens(story.title, lex);
    if (rare.length === 0) return { videos: [], matched: [], leadDays: null };

    const rareSet = new Set(rare);
    const found: (Video & { shared: string[] })[] = [];

    for (const video of videos) {
      if (video.publishedAt < story.publishedAt - SLACK_MS) continue;

      const shared = [...TitleWords.of(video.title)].filter((token) => rareSet.has(token));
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

  static statusOf(videos: number): CoverageStatus {
    return videos === 0 ? "open" : videos <= 2 ? "starting" : "covered";
  }
}
