import { afterEach, describe, expect, it, vi } from "vitest";
import { Interest } from "../../domain/interest/interest";
import { HackerNewsSource } from "./hacker-news.source";
import { WikipediaSource } from "./wikipedia.source";

/**
 * Обидва відкриті джерела інтересу — підмінені: перевіряється не їхня робота, а
 * те, що ми в них питаємо і як читаємо відповідь. Саме тут легко помилитись на
 * добу чи прочитати «ще не пораховано» як «нуль».
 */

const DAY = 86_400_000;
const day = (iso: string) => Interest.dayOf(Date.parse(`${iso}T00:00:00Z`));

type Reply = { status?: number; body: unknown };

/** Джерело відповідає за правилом від адреси; повертає, про що його питали. */
function answers(reply: (url: URL) => Reply): URL[] {
  const asked: URL[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: string | URL | Request) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    asked.push(url);
    const { status = 200, body } = reply(url);
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  });
  return asked;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Вікіпедія", () => {
  const wiki = new WikipediaSource();

  it("перегляди — по добах, від першої до останньої, яку вона вже віддала", async () => {
    const asked = answers(() => ({
      body: {
        items: [
          { timestamp: "2026092000", views: 486 },
          { timestamp: "2026092100", views: 0 },
          { timestamp: "2026092200", views: 579 },
        ],
      },
    }));

    const read = await wiki.read("React (software)", day("2026-09-20"), day("2026-09-27"));

    expect(asked[0]!.pathname).toContain("/React_(software)/daily/2026092000/2026092700");
    expect(read.points).toEqual([
      { day: day("2026-09-20"), value: 486 },
      { day: day("2026-09-21"), value: 0 },
      { day: day("2026-09-22"), value: 579 },
    ]);
    expect(read.toDay).toBe(day("2026-09-22"));
  });

  it("404 — переглядів за ці дні немає, а не помилка", async () => {
    answers(() => ({ status: 404, body: { type: "not found" } }));
    expect(await wiki.read("Нова стаття", 100, 110)).toEqual({ points: [], toDay: null });
  });

  it("пошук відкидає сторінки неоднозначності й тримає порядок релевантності", async () => {
    answers(() => ({
      body: {
        query: {
          pages: [
            { title: "React Native", index: 3, description: "Open-source mobile application framework" },
            { title: "React", index: 1, description: "Topics referred to by the same term", pageprops: { disambiguation: "" } },
            { title: "React (software)", index: 2, description: "JavaScript library for building user interfaces" },
          ],
        },
      },
    }));

    const found = await wiki.search("React");
    expect(found.map((a) => a.title)).toEqual(["React (software)", "React Native"]);
    expect(found[0]!.url).toBe("https://en.wikipedia.org/wiki/React_(software)");
  });

  it("назва статті — та, куди веде перенаправлення", async () => {
    answers(() => ({ body: { query: { pages: [{ title: "React (software)" }] } } }));
    expect(await wiki.resolve("ReactJS")).toBe("React (software)");
  });

  it("сторінку неоднозначності й неіснуючу статтю не бере", async () => {
    answers(() => ({ body: { query: { pages: [{ title: "React", pageprops: { disambiguation: "" } }] } } }));
    await expect(wiki.resolve("React")).rejects.toThrow("неоднозначності");

    vi.restoreAllMocks();
    answers(() => ({ body: { query: { pages: [{ title: "Qwertyuiop", missing: true }] } } }));
    await expect(wiki.resolve("Qwertyuiop")).rejects.toThrow("немає");
  });
});

describe("Hacker News", () => {
  const hn = new HackerNewsSource();

  it("шукає фразою цілими словами в назві й складає бали по добах", async () => {
    const at = (iso: string) => Date.parse(iso) / 1000;
    const asked = answers(() => ({
      body: {
        nbHits: 3,
        hits: [
          { created_at_i: at("2026-09-20T10:00:00Z"), points: 100 },
          { created_at_i: at("2026-09-20T22:00:00Z"), points: 5 },
          { created_at_i: at("2026-09-21T01:00:00Z"), points: null },
        ],
      },
    }));

    const read = await hn.read("bun", day("2026-09-20"), day("2026-09-21"));

    const params = asked[0]!.searchParams;
    expect(params.get("query")).toBe('"bun"');
    expect(params.get("restrictSearchableAttributes")).toBe("title");
    expect(params.get("queryType")).toBe("prefixNone");
    expect(params.get("typoTolerance")).toBe("false");
    expect(params.get("numericFilters")).toBe(
      `created_at_i>=${day("2026-09-20") * 86_400},created_at_i<${(day("2026-09-21") + 1) * 86_400}`,
    );
    // Доба без дописів — прочитаний нуль: Hacker News видно цілком.
    expect(read.points).toEqual([
      { day: day("2026-09-20"), value: 105 },
      { day: day("2026-09-21"), value: 0 },
    ]);
    expect(read.toDay).toBe(day("2026-09-21"));
  });

  it("вікно, де дописів більше за тисячу, ділиться — і нічого не губиться", async () => {
    const from = day("2026-01-01");
    const to = from + 99;
    const asked = answers((url) => {
      const filters = url.searchParams.get("numericFilters")!;
      const [start, end] = [...filters.matchAll(/(\d+)/g)].map((m) => Number(m[1]));
      // Усе вікно — 2500 дописів: відповідь обрізана. Частини — по одному допису.
      if (end! - start! > 90 * 86_400) return { body: { nbHits: 2500, hits: [] } };
      return { body: { nbHits: 1, hits: [{ created_at_i: start, points: 1 }] } };
    });

    const read = await hn.read("rust", from, to);

    const parts = asked.length - 1;
    expect(parts).toBeGreaterThanOrEqual(3);
    expect(read.points.reduce((sum, p) => sum + p.value, 0)).toBe(parts);
  });

  it("надто загальна тема упирається в межу запитів, а не читає весь Hacker News", async () => {
    answers(() => ({ body: { nbHits: 1_000_000, hits: [] } }));
    await expect(hn.read("ai", 0, 729)).rejects.toThrow("надто загальна");
  });
});

describe("доби", () => {
  it("день — за UTC", () => {
    expect(Interest.stamp(day("2026-09-28"))).toBe("20260928");
    expect(day("2026-09-28") * DAY).toBe(Date.parse("2026-09-28T00:00:00Z"));
  });
});
