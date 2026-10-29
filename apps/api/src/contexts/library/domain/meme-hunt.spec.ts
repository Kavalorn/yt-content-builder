import { describe, expect, it } from "vitest";
import { MEME_CATEGORIES, MEMES_MAX, MemeHuntRules, MemePrompt, MemeReply } from "./meme-hunt";

describe("MemeHuntRules", () => {
  it("запит — один абзац; порожній — відмова", () => {
    expect(MemeHuntRules.prompt("  меми\n\nпро   паніку ")).toBe("меми про паніку");
    expect(() => MemeHuntRules.prompt("   ")).toThrow("які меми шукати");
    expect(() => MemeHuntRules.prompt(42)).toThrow();
  });

  it("ім'я файлу — латиницею з назви мему", () => {
    expect(MemeHuntRules.stem("Y'all Got Any More Of That")).toBe("yall-got-any-more-of-that");
    expect(MemeHuntRules.stem("Stonks")).toBe("stonks");
    expect(MemeHuntRules.stem("Мем")).toBe("meme");
  });
});

describe("MemeReply", () => {
  it("останній JSON: без адреси, без назви й повтори — геть; не більше восьми", () => {
    const memes = [
      { url: "https://a.example/1.jpg", name: "One", aliases: ["1", 7], categories: ["brainrot"], tags: ["радість"] },
      { url: "https://a.example/1.jpg", name: "One again" },
      { url: "https://a.example/2.jpg", name: "one" },
      { url: "ftp://a.example/3.jpg", name: "Three" },
      { url: "https://a.example/4.jpg", name: "  " },
      ...Array.from({ length: 12 }, (_, i) => ({ url: `https://b.example/${i}.jpg`, name: `Meme ${i}` })),
    ];
    const parsed = MemeReply.parse(`{"memes":[]}\nа ось справжнє:\n${JSON.stringify({ memes, missing: ["Hackerman"] })}`);
    expect(parsed.memes[0]).toEqual({
      url: "https://a.example/1.jpg",
      name: "One",
      aliases: ["1"],
      categories: ["brainrot"],
      tags: ["радість"],
    });
    expect(parsed.memes[1]!.categories).toEqual([]);
    expect(parsed.memes).toHaveLength(MEMES_MAX);
    expect(parsed.memes.map((m) => m.name)).not.toContain("one");
    expect(parsed.missing).toEqual(["Hackerman"]);
    expect(MemeReply.parse("нічого")).toEqual({ memes: [], missing: [] });
  });
});

describe("MemePrompt", () => {
  it("запит, наявні меми, емоції й категорії набору; без набору — без цих блоків", () => {
    const full = MemePrompt.build({
      request: "щось про паніку",
      existing: ["This Is Fine"],
      vocabulary: ["паніка", "хаос"],
      categories: ["skibidi", "класика"],
    });
    expect(full).toContain('"""\nщось про паніку\n"""');
    expect(full).toContain("- This Is Fine");
    expect(full).toContain("wherever they fit: паніка, хаос");
    // Свої категорії набору — першими, далі типові без повторів.
    expect(full).toContain(`Pick from: skibidi, класика, ${MEME_CATEGORIES.filter((c) => c !== "класика").join(", ")}.`);
    const bare = MemePrompt.build({ request: "Stonks", existing: [], vocabulary: [], categories: [] });
    expect(bare).not.toContain("Already in the library");
    expect(bare).not.toContain("wherever they fit");
    expect(bare).toContain("brainrot");
  });
});
