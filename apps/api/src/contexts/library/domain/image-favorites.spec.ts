import { describe, expect, it } from "vitest";
import { ImageFavorites } from "./image-favorites";

const model = (id: string, created: number | null = null) => ({ id, name: id, created });

describe("ImageFavorites", () => {
  it("читає лише рядки й без повторів", () => {
    expect(ImageFavorites.parse('["a", 1, "b", "a", ""]')).toEqual(["a", "b"]);
    expect(ImageFavorites.parse("не json")).toEqual([]);
    expect(ImageFavorites.parse(null)).toEqual([]);
  });

  it("нова зірочка стає в кінець обраних, знята — зникає", () => {
    expect(ImageFavorites.toggle(["a", "b"], "c", true)).toEqual(["a", "b", "c"]);
    expect(ImageFavorites.toggle(["a", "b"], "a", false)).toEqual(["b"]);
    // Повторна зірочка (подвійний клік) місця не міняє.
    expect(ImageFavorites.toggle(["a", "b"], "a", true)).toEqual(["a", "b"]);
  });

  it("обрані нагорі в порядку позначення, решта — новіші вище", () => {
    const list = [model("old", 1), model("new", 3), model("fav2", 2), model("fav1", 0)];
    expect(ImageFavorites.order(list, ["fav1", "fav2"]).map((m) => m.id)).toEqual([
      "fav1",
      "fav2",
      "new",
      "old",
    ]);
  });
});
