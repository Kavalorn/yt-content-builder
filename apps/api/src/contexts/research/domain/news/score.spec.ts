import { describe, expect, it } from "vitest";
import { StoryScoring } from "./score";
import { NewsCoverage } from "./match";
import type { Source, Story } from "./types";

/**
 * Стрічка новин вирішує дві речі: що помітно й чи про це вже зняли.
 *
 * Перше — та сама думка, що й у трендах, лише з поправкою на час життя: новина
 * гасне за півтори доби, відео — за тиждень. Друге — здогад за рідкісними
 * словами; він навмисно грубий, тож перевіряється саме його межа.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 2, 15, 12);

const source = (over: Partial<Source> = {}): Source => ({
  title: "Hacker News",
  kind: "hn",
  median: 120,
  ...over,
});

const story = (over: Partial<Story> = {}): Story => ({
  id: "st",
  sourceId: "src",
  title: "Новина",
  url: "https://example.com/story",
  discussion: null,
  author: null,
  publishedAt: NOW - 4 * HOUR,
  firstSeen: NOW - 4 * HOUR,
  seenAt: NOW,
  score: 240,
  comments: 40,
  prevScore: null,
  prevSeen: null,
  hidden: 0,
  ...over,
});

describe("оцінка новини", () => {
  it("однакові бали важать по-різному в різних джерелах", () => {
    const loud = StoryScoring.score(story({ score: 500 }), source({ median: 120 }), NOW);
    const quiet = StoryScoring.score(story({ score: 500 }), source({ median: 500 }), NOW);

    expect(loud.outlier).toBeGreaterThan(quiet.outlier!);
    expect(loud.heat).toBeGreaterThan(quiet.heat);
  });

  it("джерело без балів не мовчить: така новина важить одиницю", () => {
    // Techmeme каже лише «вийшло», без цифри уваги. Нуль ховав би такі
    // матеріали назавжди, вигадана цифра була б брехнею.
    const scored = StoryScoring.score(story({ score: null }), source({ median: null }), NOW);

    expect(scored.outlier).toBeNull();
    expect(scored.heat).toBeGreaterThan(0);
    expect(scored.heat).toBeLessThanOrEqual(1);
  });

  it("за півтори доби помітність спадає вдвічі", () => {
    const fresh = StoryScoring.score(story({ publishedAt: NOW }), source(), NOW);
    const later = StoryScoring.score(story({ publishedAt: NOW - 36 * HOUR }), source(), NOW);

    expect(later.heat / fresh.heat).toBeCloseTo(0.5, 2);
  });

  it("розгін — з різниці обходів", () => {
    const scored = StoryScoring.score(
      story({
        publishedAt: NOW - 10 * HOUR,
        score: 300,
        prevScore: 100,
        prevSeen: NOW - 2 * HOUR,
        seenAt: NOW,
      }),
      source(),
      NOW,
    );

    expect(scored.growth).toBe(100); // 200 балів за дві години
    expect(scored.rising).toBeGreaterThan(1); // швидше, ніж у середньому за життя
  });

  it("сортування за свіжістю не дивиться на бали", () => {
    const scored = [
      StoryScoring.score(story({ id: "old", publishedAt: NOW - 2 * DAY, score: 5_000 }), source(), NOW),
      StoryScoring.score(story({ id: "new", publishedAt: NOW - HOUR, score: 3 }), source(), NOW),
    ];

    expect(StoryScoring.sort(scored, "fresh").map((s) => s.id)).toEqual(["new", "old"]);
    // За помітністю — навпаки: гучне позавчорашнє переважує свіже, але дрібне.
    // Два різні питання, два різні порядки, і плутати їх не можна.
    expect(StoryScoring.sort(scored, "heat").map((s) => s.id)).toEqual(["old", "new"]);
  });

  const ids = (list: { id: string }[]) => list.map((s) => s.id);

  it("без балів — у кінці, хоч за множником, хоч за балами, в обидва боки", () => {
    const hn = StoryScoring.score(story({ id: "hn", score: 600 }), source(), NOW);
    // Techmeme балів не дає: у нього немає ні множника, ні балів.
    const rss = StoryScoring.score(
      story({ id: "rss", sourceId: "tm", score: null }),
      source({ title: "Techmeme", median: null }),
      NOW,
    );

    for (const key of ["outlier", "score"] as const) {
      expect(ids(StoryScoring.sort([rss, hn], key))).toEqual(["hn", "rss"]);
      expect(ids(StoryScoring.sort([rss, hn], key, "asc"))).toEqual(["hn", "rss"]);
    }
  });

  it("за джерелом — групами за абеткою, у групі найбільший множник спершу", () => {
    const lobsters = source({ title: "Lobsters", median: 20 });
    const list = [
      StoryScoring.score(story({ id: "lb", sourceId: "lb", score: 60 }), lobsters, NOW),
      StoryScoring.score(story({ id: "hn-small", score: 130 }), source(), NOW),
      // Старше, але вшестеро: «помітне» ставить його нижче за свіже.
      StoryScoring.score(story({ id: "hn-big", score: 720, publishedAt: NOW - 5 * DAY }), source(), NOW),
    ];
    const byHeat = ids(StoryScoring.sort(list, "heat"));
    expect(byHeat.indexOf("hn-small")).toBeLessThan(byHeat.indexOf("hn-big"));

    expect(ids(StoryScoring.sort(list, "source"))).toEqual(["hn-big", "hn-small", "lb"]);
    expect(ids(StoryScoring.sort(list, "source", "desc"))).toEqual(["lb", "hn-big", "hn-small"]);
  });

  it("коментарі — окремий порядок від балів", () => {
    const loud = StoryScoring.score(story({ id: "loud", score: 900, comments: 20 }), source(), NOW);
    const argued = StoryScoring.score(story({ id: "argued", score: 150, comments: 400 }), source(), NOW);

    expect(ids(StoryScoring.sort([argued, loud], "score"))).toEqual(["loud", "argued"]);
    expect(ids(StoryScoring.sort([loud, argued], "comments"))).toEqual(["argued", "loud"]);
  });
});

describe("зірки GitHub", () => {
  /*
   * Бали HN набираються за добу й далі стоять, зірки GitHub ідуть тижнями.
   * Порівнювати суму — означало б ставити вгору тих, хто просто довше живе, а
   * вчорашній репозиторій, заради якого джерело й заведене, ховати.
   */
  const github = (over: Partial<Source> = {}) =>
    source({ title: "Нові репозиторії GitHub", kind: "github", median: 300, ...over });

  it("порівнюються темпом: учорашній із шістьмастами помітніший за десятиденний із трьома тисячами", () => {
    const young = StoryScoring.score(story({ id: "young", publishedAt: NOW - DAY, score: 600 }), github(), NOW);
    const old = StoryScoring.score(
      story({ id: "old", publishedAt: NOW - 10 * DAY, score: 3_000 }),
      github(),
      NOW,
    );

    expect(young.outlier).toBeCloseTo(2);
    expect(old.outlier).toBeCloseTo(1);
    expect(StoryScoring.sort([old, young], "heat").map((s) => s.id)).toEqual(["young", "old"]);

    // Бали HN за добу вже не зростуть — там сума і є мірило.
    const settled = StoryScoring.score(story({ publishedAt: NOW - 10 * DAY, score: 3_000 }), source({ median: 300 }), NOW);
    expect(settled.outlier).toBeCloseTo(10);
  });

  it("молодшому за добу темп рахується за повну добу", () => {
    // Сто зірок за дві години — це не тисяча двісті «за добу».
    const scored = StoryScoring.score(
      story({ publishedAt: NOW - 2 * HOUR, score: 100 }),
      github({ median: 100 }),
      NOW,
    );

    expect(scored.outlier).toBeCloseTo(1);
  });

  it("типове — темп останнього прочитання, без тих, хто випав із верхівки", () => {
    // Вісім дозрілих у свіжому прочитанні: темп 100…800 зірок за добу.
    const latest = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
      publishedAt: NOW - (n + 1) * DAY,
      seenAt: NOW,
      score: n * 100 * (n + 1),
    }));
    // Випали з верхівки п'ять днів тому — їхні зірки з тих пір прибули, і
    // давній замір лише тягнув би типове вниз.
    const dropped = Array.from({ length: 10 }, () => ({
      publishedAt: NOW - 6 * DAY,
      seenAt: NOW - 5 * DAY,
      score: 20,
    }));
    // Дві години життя — ще не привід щось про нього казати.
    const newborn = { publishedAt: NOW - 2 * HOUR, seenAt: NOW, score: 5_000 };
    const stored = [...latest, ...dropped, newborn];

    expect(StoryScoring.sourceBase(stored, NOW, "github")).toEqual({ median: 450, sample: 8 });
    // Бали HN не старіють: там типове — з усього збереженого, як і було.
    expect(StoryScoring.sourceBase(stored, NOW, "hn").sample).toBe(18);
  });
});

describe("чи вже зняли про це відео", () => {
  /*
   * Корпус — це все, що ми бачили: і новини, і назви відео ніші. Слово
   * вважається промовистим, якщо трапляється рідше, ніж у двадцятій частині
   * назв, але не рідше трьох разів (на малому корпусі частка нічого не
   * означає). Тому «claude» тут навмисно в половині назв.
   */
  const corpus = [
    "Claude пише код",
    "Claude і робота з файлами",
    "Claude проти конкурентів",
    "Claude у терміналі",
    "Огляд тижня в ШІ",
    "Що нового в моделях",
    "Локальні моделі на одній відеокарті",
    "Чому інференс такий дорогий",
  ];

  it("часте слово ніші не рахується за збіг", () => {
    const lex = NewsCoverage.lexicon(corpus);

    // «claude» у кожному другому матеріалі — за ним збіг нічого не означає.
    expect(NewsCoverage.rareTokens("Claude і новий чип Cerebras", lex)).not.toContain("claude");
    expect(NewsCoverage.rareTokens("Claude і новий чип Cerebras", lex)).toContain("cerebras");
  });

  it("знаходить відео за рідкісним словом і міряє випередження", () => {
    const lex = NewsCoverage.lexicon(corpus);
    const published = NOW - 5 * DAY;

    const found = NewsCoverage.coverage(
      { title: "Cerebras показав 17 000 токенів за секунду", publishedAt: published },
      [
        {
          id: "v1",
          title: "Cerebras: що це означає",
          url: "https://youtu.be/v1",
          channelTitle: "Канал",
          publishedAt: published + 2 * DAY,
        },
      ],
      lex,
    );

    expect(found.videos.map((v) => v.id)).toEqual(["v1"]);
    expect(found.matched).toContain("cerebras");
    expect(found.leadDays).toBe(2);
  });

  it("відео, зняте задовго до новини, не може бути про неї", () => {
    const lex = NewsCoverage.lexicon(corpus);
    const published = NOW - DAY;

    const found = NewsCoverage.coverage(
      { title: "Cerebras показав 17 000 токенів за секунду", publishedAt: published },
      [
        {
          id: "early",
          title: "Cerebras: старий огляд",
          url: "https://youtu.be/early",
          channelTitle: "Канал",
          publishedAt: published - 3 * DAY,
        },
      ],
      lex,
    );

    expect(found.videos).toEqual([]);
    expect(found.leadDays).toBeNull();
  });

  it("ролик того ж ранку зараховується — подія сталася раніше за новину", () => {
    const lex = NewsCoverage.lexicon(corpus);
    const published = NOW - DAY;

    const found = NewsCoverage.coverage(
      { title: "Cerebras показав 17 000 токенів за секунду", publishedAt: published },
      [
        {
          id: "same-day",
          title: "Cerebras: перші цифри",
          url: "https://youtu.be/same-day",
          channelTitle: "Канал",
          publishedAt: published - 6 * HOUR,
        },
      ],
      lex,
    );

    expect(found.videos.map((v) => v.id)).toEqual(["same-day"]);
  });

  it("порожнє поле, початок і зайнята тема — три різні стани", () => {
    expect(NewsCoverage.statusOf(0)).toBe("open");
    expect(NewsCoverage.statusOf(2)).toBe("starting");
    expect(NewsCoverage.statusOf(3)).toBe("covered");
  });
});
