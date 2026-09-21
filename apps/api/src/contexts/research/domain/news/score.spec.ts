import { describe, expect, it } from "vitest";
import { scoreStory, sortStories } from "./score";
import { coverage, lexicon, rareTokens, statusOf } from "./match";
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
    const loud = scoreStory(story({ score: 500 }), source({ median: 120 }), NOW);
    const quiet = scoreStory(story({ score: 500 }), source({ median: 500 }), NOW);

    expect(loud.outlier).toBeGreaterThan(quiet.outlier!);
    expect(loud.heat).toBeGreaterThan(quiet.heat);
  });

  it("джерело без балів не мовчить: така новина важить одиницю", () => {
    // Techmeme каже лише «вийшло», без цифри уваги. Нуль ховав би такі
    // матеріали назавжди, вигадана цифра була б брехнею.
    const scored = scoreStory(story({ score: null }), source({ median: null }), NOW);

    expect(scored.outlier).toBeNull();
    expect(scored.heat).toBeGreaterThan(0);
    expect(scored.heat).toBeLessThanOrEqual(1);
  });

  it("за півтори доби помітність спадає вдвічі", () => {
    const fresh = scoreStory(story({ publishedAt: NOW }), source(), NOW);
    const later = scoreStory(story({ publishedAt: NOW - 36 * HOUR }), source(), NOW);

    expect(later.heat / fresh.heat).toBeCloseTo(0.5, 2);
  });

  it("розгін — з різниці обходів", () => {
    const scored = scoreStory(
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
      scoreStory(story({ id: "old", publishedAt: NOW - 2 * DAY, score: 5_000 }), source(), NOW),
      scoreStory(story({ id: "new", publishedAt: NOW - HOUR, score: 3 }), source(), NOW),
    ];

    expect(sortStories(scored, "fresh").map((s) => s.id)).toEqual(["new", "old"]);
    // За помітністю — навпаки: гучне позавчорашнє переважує свіже, але дрібне.
    // Два різні питання, два різні порядки, і плутати їх не можна.
    expect(sortStories(scored, "heat").map((s) => s.id)).toEqual(["old", "new"]);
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
    const lex = lexicon(corpus);

    // «claude» у кожному другому матеріалі — за ним збіг нічого не означає.
    expect(rareTokens("Claude і новий чип Cerebras", lex)).not.toContain("claude");
    expect(rareTokens("Claude і новий чип Cerebras", lex)).toContain("cerebras");
  });

  it("знаходить відео за рідкісним словом і міряє випередження", () => {
    const lex = lexicon(corpus);
    const published = NOW - 5 * DAY;

    const found = coverage(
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
    const lex = lexicon(corpus);
    const published = NOW - DAY;

    const found = coverage(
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
    const lex = lexicon(corpus);
    const published = NOW - DAY;

    const found = coverage(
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
    expect(statusOf(0)).toBe("open");
    expect(statusOf(2)).toBe("starting");
    expect(statusOf(3)).toBe("covered");
  });
});
