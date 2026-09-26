import { describe, expect, it } from "vitest";
import { AbTestRules } from "./ab-test";

/**
 * A/B-тест іде в YouTube Studio, і API про нього мовчить. Усе, що звідси
 * видно, — картинка й назва на відео, тож помилка тут означає записати в
 * історію переможцем не той варіант. Перевіряється саме це.
 */

/** Сіра картинка 17×16 з функції яскравості. */
const image = (at: (x: number, y: number) => number): Uint8Array => {
  const out = new Uint8Array(AbTestRules.PRINT_WIDTH * AbTestRules.PRINT_HEIGHT);
  for (let y = 0; y < AbTestRules.PRINT_HEIGHT; y++) {
    for (let x = 0; x < AbTestRules.PRINT_WIDTH; x++) out[y * AbTestRules.PRINT_WIDTH + x] = at(x, y) & 0xff;
  }
  return out;
};

/** Псевдовипадкові пікселі: сусідні зерна дають незалежні картинки. */
const noise = (seed: number) =>
  image((x, y) => Math.floor(Math.abs(Math.sin(seed * 97 + x * 12.9898 + y * 78.233) * 43758.5453) % 256));

describe("відбиток мініатюри", () => {
  it("256 бітів — 64 шістнадцяткові знаки", () => {
    expect(AbTestRules.printOf(noise(1))).toMatch(/^[0-9a-f]{64}$/);
  });

  it("та сама картинка дає той самий відбиток, і відстань до себе — нуль", () => {
    const a = AbTestRules.printOf(noise(7));
    expect(AbTestRules.printOf(noise(7))).toBe(a);
    expect(AbTestRules.printDistance(a, a)).toBe(0);
  });

  it("стискання й дрібні зсуви яскравості відбитка майже не чіпають", () => {
    const base = noise(3);
    // Те, що робить із картинкою JPEG YouTube: трохи шуму в кожному пікселі.
    const recompressed = base.map((v, i) => Math.max(0, Math.min(255, v + ((i % 3) - 1))));
    expect(AbTestRules.printDistance(AbTestRules.printOf(base), AbTestRules.printOf(recompressed))).toBeLessThan(0.05);
  });

  it("чужі картинки розходяться десь на половину бітів", () => {
    const d = AbTestRules.printDistance(AbTestRules.printOf(noise(1)), AbTestRules.printOf(noise(2)));
    expect(d).toBeGreaterThan(0.3);
    expect(d).toBeLessThan(0.7);
  });

  it("замала картинка — помилка, а не відбиток із нулів", () => {
    expect(() => AbTestRules.printOf(new Uint8Array(10))).toThrow(/17×16/);
  });

  it("відбитки різної довжини не порівнюються — відстань найбільша", () => {
    expect(AbTestRules.printDistance("ab", "abcd")).toBe(1);
  });
});

describe("котра мініатюра на відео", () => {
  const prints = [1, 2, 3].map((seed) => AbTestRules.printOf(noise(seed)));

  it("впізнає свою серед трьох", () => {
    expect(AbTestRules.whichThumb(prints[1]!, prints)).toBe(1);
    expect(AbTestRules.whichThumb(prints[2]!, prints)).toBe(2);
  });

  it("чужа картинка — не з набору", () => {
    expect(AbTestRules.whichThumb(AbTestRules.printOf(noise(99)), prints)).toBeNull();
  });

  it("варіант без відбитка пропускається, а не впізнається випадково", () => {
    expect(AbTestRules.whichThumb(prints[0]!, [null, prints[1]!, prints[0]!])).toBe(2);
  });

  it("два майже однакові варіанти — не вгадує, котрий із них", () => {
    const flip = (hex: string, at: number) =>
      hex.slice(0, at) + ((Number.parseInt(hex[at]!, 16) ^ 1).toString(16)) + hex.slice(at + 1);
    const twin = flip(prints[0]!, 5);
    expect(AbTestRules.whichThumb(prints[0]!, [prints[0]!, twin])).toBeNull();
  });
});

describe("котра назва на відео", () => {
  const titles = ["Local TTS breaks", "Why local TTS fails", "Three TTS traps"];

  it("знаходить свою", () => {
    expect(AbTestRules.whichTitle("Why local TTS fails", titles)).toBe(1);
  });

  it("регістр, пробіли й лапки — та сама назва", () => {
    expect(AbTestRules.whichTitle("  why  LOCAL tts fails ", titles)).toBe(1);
    expect(AbTestRules.whichTitle("Він сказав «так»", ['Він сказав "так"'])).toBe(0);
  });

  it("чужа назва — не з набору", () => {
    expect(AbTestRules.whichTitle("Something else", titles)).toBeNull();
  });
});

describe("назви варіантів", () => {
  it("по одній на мініатюру, на місці своєї картинки", () => {
    expect(AbTestRules.variantTitles("Main", ["Other", "Third"], 3)).toEqual(["Main", "Other", "Third"]);
  });

  it("порожня — «як у A» — тримає своє місце", () => {
    expect(AbTestRules.variantTitles("Main", ["", "Third"], 3)).toEqual(["Main", "", "Third"]);
  });

  it("назва, що збігається з головною, — теж «як у A»", () => {
    expect(AbTestRules.variantTitles("Main", ["  main "], 2)).toEqual(["Main", ""]);
  });

  it("назв рівно стільки, скільки мініатюр", () => {
    expect(AbTestRules.variantTitles("A", ["B", "C"], 2)).toEqual(["A", "B"]);
    expect(AbTestRules.variantTitles("A", [], 3)).toEqual(["A", "", ""]);
  });

  it("порожня назва не впізнається — відео з назвою A не стає ще й B", () => {
    expect(AbTestRules.whichTitle("Main", ["Main", "", "Third"])).toBe(0);
    expect(AbTestRules.whichTitle("", ["Main", "", "Third"])).toBeNull();
  });
});

describe("підсумок тесту", () => {
  it("два тижні від запуску", () => {
    expect(AbTestRules.resultDueAt(0)).toBe(14 * 86_400_000);
  });

  it("назви, яких не тестували, підсумку не мають", () => {
    expect(AbTestRules.titlesTested(["Main", "", ""])).toBe(false);
    expect(AbTestRules.verdictOf({ thumb: 2, title: 0 }, ["Main", "", ""])).toEqual({ keptThumb: 2, keptTitle: null });
  });

  it("не з набору — так і записується, без здогаду", () => {
    expect(AbTestRules.verdictOf({ thumb: null, title: 0 }, ["A", "B", "C"])).toEqual({ keptThumb: null, keptTitle: 0 });
  });
});

describe("правка набору після вивантаження", () => {
  it("назви переписуються, а назва як у A стає порожньою", () => {
    expect(AbTestRules.retitled([" Нова  A ", "нова a", "Своя C"], 3)).toEqual(["Нова A", "", "Своя C"]);
  });

  it("без назви A набір не приймається", () => {
    expect(AbTestRules.retitled(["", "B", "C"], 3)).toBeTypeOf("string");
    expect(AbTestRules.retitled(["A", "B"], 3)).toBeTypeOf("string");
  });

  it("обмін з A не міняє назви незачепленого варіанта «як у A»", () => {
    expect(AbTestRules.swappedTitles(["Головна", "", "Третя"], 0, 2)).toEqual(["Третя", "Головна", "Головна"]);
    expect(AbTestRules.swappedTitles(["Головна", "Друга", ""], 0, 1)).toEqual(["Друга", "Головна", "Головна"]);
    expect(AbTestRules.swappedTitles(["Головна", "", "Третя"], 1, 2)).toEqual(["Головна", "Третя", ""]);
  });

  it("підсумок їде за своїм варіантом", () => {
    expect(AbTestRules.swappedIndex(1, 1, 2)).toBe(2);
    expect(AbTestRules.swappedIndex(2, 1, 2)).toBe(1);
    expect(AbTestRules.swappedIndex(0, 1, 2)).toBe(0);
    expect(AbTestRules.swappedIndex(null, 1, 2)).toBeNull();
  });
});
