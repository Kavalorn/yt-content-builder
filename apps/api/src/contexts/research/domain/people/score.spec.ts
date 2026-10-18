import { describe, expect, it } from "vitest";
import { PostScoring } from "./score";

const NOW = Date.UTC(2026, 9, 18, 12);
const HOUR = 3_600_000;

const post = (ageHours: number, likes: number | null, views: number | null = null, replies: number | null = null, pinned = false) => ({
  publishedAt: NOW - ageHours * HOUR,
  pinned,
  likes,
  views,
  replies,
});

describe("PostScoring.base", () => {
  it("медіана з дозрілих постів — по кожному числу окремо", () => {
    const base = PostScoring.base(
      [post(30, 100, 10_000, 10), post(50, 200, 20_000, 20), post(70, 300, 30_000, 30), post(90, 400, 40_000, 40), post(110, 500, 50_000, 50)],
      NOW,
    );
    expect(base).toEqual({ median: { likes: 300, views: 30_000, replies: 30 }, sample: 5 });
  });

  it("молоді й закріплений у типове не йдуть", () => {
    const base = PostScoring.base(
      [post(2, 5), post(10, 7), post(30, 100), post(40, 100), post(50, 100), post(60, 100), post(500, 90_000, null, null, true)],
      NOW,
    );
    expect(base.sample).toBe(4);
    expect(base.median?.likes).toBe(100);
  });

  it("замало дозрілих — мірила немає; число, якого бракує, — своє null", () => {
    expect(PostScoring.base([post(30, 1), post(40, 2), post(50, 3)], NOW)).toEqual({ median: null, sample: 3 });
    const base = PostScoring.base([post(30, 1, 10), post(40, 2, 20), post(50, 3, null), post(60, 4, null)], NOW);
    expect(base.median).toEqual({ likes: 3, views: null, replies: null });
  });
});

describe("PostScoring.sort", () => {
  const row = (id: string, ageHours: number, likes: number | null, times: number | null, name = "B", text = "") => ({
    id,
    name,
    text,
    publishedAt: NOW - ageHours * HOUR,
    likes,
    views: likes === null ? null : likes * 10,
    replies: null,
    outlier: { likes: times, views: null, replies: null },
  });
  const list = [row("a", 1, 10, 0.5, "Сем", "ok"), row("b", 5, 900, null, "Андрій", "🚀🚀🚀"), row("c", 3, 300, 3, "Дем", "agents")];
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

  it("свіжі першими; числа — більші спершу; напрям перевертає", () => {
    expect(ids(PostScoring.sort(list, "fresh"))).toEqual(["a", "c", "b"]);
    expect(ids(PostScoring.sort(list, "likes"))).toEqual(["b", "c", "a"]);
    expect(ids(PostScoring.sort(list, "likes", "asc"))).toEqual(["a", "c", "b"]);
    expect(ids(PostScoring.sort(list, "person"))).toEqual(["b", "c", "a"]);
  });

  it("довжина — кодовими точками: емодзі — один знак", () => {
    expect(PostScoring.chars("🚀🚀🚀")).toBe(3);
    expect(ids(PostScoring.sort(list, "length"))).toEqual(["c", "b", "a"]);
    expect(ids(PostScoring.sort(list, "length", "asc"))).toEqual(["a", "b", "c"]);
  });

  it("без множника — у кінці в обидва боки", () => {
    expect(ids(PostScoring.sort(list, "outlier"))).toEqual(["c", "a", "b"]);
    expect(ids(PostScoring.sort(list, "outlier", "asc"))).toEqual(["a", "c", "b"]);
  });

  it("знає лише свої ключі", () => {
    expect(PostScoring.isSort("views")).toBe(true);
    expect(PostScoring.isSort("heat")).toBe(false);
  });
});

describe("PostScoring.outlier", () => {
  it("у скільки разів більше за типове", () => {
    expect(PostScoring.outlier({ likes: 900, views: 15_000, replies: null }, { likes: 300, views: 30_000, replies: 30 })).toEqual({
      likes: 3,
      views: 0.5,
      replies: null,
    });
    expect(PostScoring.outlier({ likes: 900, views: 1, replies: 1 }, null)).toEqual({ likes: null, views: null, replies: null });
  });
});
