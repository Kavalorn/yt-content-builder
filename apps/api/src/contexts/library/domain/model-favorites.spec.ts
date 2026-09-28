import { describe, expect, it } from "vitest";
import { ModelFavorites } from "./model-favorites";

const model = (id: string, created: number | null = null) => ({ id, name: id, created });

describe("ModelFavorites", () => {
  it("читає лише рядки й без повторів", () => {
    expect(ModelFavorites.parse('["a", 1, "b", "a", ""]')).toEqual(["a", "b"]);
    expect(ModelFavorites.parse("не json")).toEqual([]);
    expect(ModelFavorites.parse(null)).toEqual([]);
  });

  it("нова зірочка стає в кінець обраних, знята — зникає", () => {
    expect(ModelFavorites.toggle(["a", "b"], "c", true)).toEqual(["a", "b", "c"]);
    expect(ModelFavorites.toggle(["a", "b"], "a", false)).toEqual(["b"]);
    // Повторна зірочка (подвійний клік) місця не міняє.
    expect(ModelFavorites.toggle(["a", "b"], "a", true)).toEqual(["a", "b"]);
  });

  it("обрані нагорі в порядку позначення, решта — новіші вище", () => {
    const list = [model("old", 1), model("new", 3), model("fav2", 2), model("fav1", 0)];
    expect(ModelFavorites.order(list, ["fav1", "fav2"]).map((m) => m.id)).toEqual([
      "fav1",
      "fav2",
      "new",
      "old",
    ]);
  });
});
