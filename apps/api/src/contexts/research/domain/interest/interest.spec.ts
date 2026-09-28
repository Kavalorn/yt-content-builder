import { describe, expect, it } from "vitest";
import { Interest, type DayValue } from "./interest";
import { TopicMatch } from "./topic-match";

/**
 * Інтерес до теми тримається на двох речах: тиждень рахується чесно — з
 * нулями там, де джерело прочитало нуль, і без вигаданих нулів там, де доби
 * воно не віддало, — а «росте» кажеться лише про те, що помітне.
 */

const END = 20_000;

/** Щоденне значення на `days` діб, що закінчуються `END`. */
const flat = (value: number, days: number, end = END): DayValue[] =>
  Array.from({ length: days }, (_, i) => ({ day: end - i, value }));

describe("тижні", () => {
  it("сума за сім діб, останній тиждень закінчується вказаною добою", () => {
    expect(Interest.weekly(flat(10, 28), END, 4)).toEqual([70, 70, 70, 70]);
  });

  it("прочитаний нуль — нуль", () => {
    const points = flat(10, 14).map((p) => (p.day === END - 1 ? { ...p, value: 0 } : p));
    expect(Interest.weekly(points, END, 2)).toEqual([70, 60]);
  });

  it("пропущена джерелом доба — невідома: тиждень добудовується, а не провалюється", () => {
    // Джерело не віддало доби посеред тижня — вона невідома, а не нуль.
    const points = flat(10, 14).filter((p) => p.day !== END - 3);
    expect(Interest.weekly(points, END, 2)).toEqual([70, 70]);
  });

  it("тиждень без жодної точки — невідомий", () => {
    expect(Interest.weekly(flat(10, 7), END, 3)).toEqual([null, null, 70]);
  });

  it("тиждень без останньої доби добудовується пропорційно, а не обривається вниз", () => {
    // Вікіпедія ще не віддала вчорашню добу: відомо шість із семи.
    expect(Interest.weekly(flat(10, 14, END - 1), END, 2)).toEqual([70, 70]);
  });

  it("менше чотирьох відомих діб — тижня не знаємо", () => {
    expect(Interest.weekly(flat(10, 3), END, 1)).toEqual([null]);
  });
});

describe("чи росте", () => {
  it("останній тиждень проти середнього за чотири попередні", () => {
    const m = Interest.momentum("wiki", [1_000, 1_000, 1_000, 1_000, 1_800]);
    expect(m.change).toBeCloseTo(0.8);
    expect(m.rising).toBe(true);
    expect(m.falling).toBe(false);
  });

  it("маленьке зростання — ще не ріст", () => {
    expect(Interest.momentum("wiki", [1_000, 1_000, 1_000, 1_000, 1_300]).rising).toBe(false);
  });

  it("утричі з десяти переглядів — шум, а не тренд", () => {
    const m = Interest.momentum("wiki", [10, 10, 10, 10, 30]);
    expect(m.change).toBeCloseTo(2);
    expect(m.rising).toBe(false);
  });

  it("тема з нуля — росте без відсотка", () => {
    const m = Interest.momentum("hn", [0, 0, 0, 0, 120]);
    expect(m.change).toBe(null);
    expect(m.rising).toBe(true);
  });

  it("спад рахується лише від помітного", () => {
    expect(Interest.momentum("wiki", [3_000, 3_000, 3_000, 3_000, 1_000]).falling).toBe(true);
    expect(Interest.momentum("wiki", [90, 90, 90, 90, 10]).falling).toBe(false);
  });

  it("без бази порівнювати нема з чим", () => {
    const m = Interest.momentum("wiki", [null, null, null, 900, 5_000]);
    expect(m).toEqual({ lastWeek: 5_000, change: null, rising: false, falling: false });
  });

  it("головне число теми — найсильніший ріст, а не середнє джерел", () => {
    const lead = Interest.lead([
      // Найбільша зміна, але під порогом — не ріст.
      { source: "wiki" as const, lastWeek: 1, change: 5, rising: false, falling: false },
      { source: "wiki" as const, lastWeek: 1, change: 0.6, rising: true, falling: false },
      { source: "hn" as const, lastWeek: 1, change: 2.5, rising: true, falling: false },
    ]);
    expect(lead?.source).toBe("hn");
  });

  it("якщо не росте ніде — зміна першого джерела з числом", () => {
    const lead = Interest.lead([
      { source: "wiki" as const, lastWeek: null, change: null, rising: false, falling: false },
      { source: "hn" as const, lastWeek: 1, change: -0.1, rising: false, falling: false },
    ]);
    expect(lead?.source).toBe("hn");
  });

  it("у списку спершу те, що росте; нова тема — вище за будь-який відсоток", () => {
    const items = [
      { name: "тихо", m: { change: 0.1, rising: false } },
      { name: "нема чисел", m: null },
      { name: "+90 %", m: { change: 0.9, rising: true } },
      { name: "з нуля", m: { change: null, rising: true } },
    ];
    expect(items.sort((a, b) => Interest.rank(a.m, b.m)).map((i) => i.name)).toEqual([
      "з нуля",
      "+90 %",
      "тихо",
      "нема чисел",
    ]);
  });
});

describe("тема в назві відео", () => {
  it("цілим словом, без регістру", () => {
    expect(TopicMatch.test("Why I switched to BUN in 2026", "Bun")).toBe(true);
    expect(TopicMatch.test("Easter bunny cake", "Bun")).toBe(false);
  });

  it("фраза — через пробіл, дефіс чи підкреслення", () => {
    expect(TopicMatch.test("Claude-Code review after a month", "Claude Code")).toBe(true);
    expect(TopicMatch.test("Claude writes code", "Claude Code")).toBe(false);
  });

  it("останнє слово — і в множині", () => {
    expect(TopicMatch.test("Building AI agents that work", "AI agent")).toBe(true);
  });

  it("назви з розділовими знаками — як є", () => {
    expect(TopicMatch.test("C++ is back", "C++")).toBe(true);
    expect(TopicMatch.test("Next.js 16 is out", "Next.js")).toBe(true);
    expect(TopicMatch.test("Next js tutorial", "Next.js")).toBe(false);
  });

  it("порожня тема не знаходить нічого", () => {
    expect(TopicMatch.pattern("  ")).toBe(null);
    expect(TopicMatch.test("будь-що", "")).toBe(false);
  });
});
