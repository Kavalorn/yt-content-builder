import { describe, expect, it } from "vitest";
import { AssetSetRules, SvgTone } from "./asset-set";

describe("AssetSetRules", () => {
  it("ім'я теки — латиницею з назви, зайняте — з числом", () => {
    expect(AssetSetRules.folder("Логотипи", new Set())).toBe("lohotypy");
    expect(AssetSetRules.folder("AI Models & Labs", new Set())).toBe("ai-models-labs");
    expect(AssetSetRules.folder("Logos", new Set(["logos", "logos-2"]))).toBe("logos-3");
    expect(AssetSetRules.folder("✨", new Set())).toBe("set");
  });

  it("файл набору — лише картинка, і без шляху", () => {
    expect(AssetSetRules.safeFile("..\\..\\config.json")).toBeNull();
    expect(AssetSetRules.safeFile("../logos/openai.svg")).toBe("openai.svg");
    expect(AssetSetRules.safeFile(".raster")).toBeNull();
    expect(AssetSetRules.safeId("../etc")).toBeNull();
  });

  it("форма: без назви — відмова; перемикачі — лише справжнє true", () => {
    expect(() => AssetSetRules.normalize({ name: "  " })).toThrow("назва");
    expect(AssetSetRules.normalize({ name: "Logos", trigger: "sometimes", scenes: { on: "yes" } })).toEqual({
      name: "Logos",
      trigger: "mention",
      scenes: { on: false, prompt: "" },
      thumb: { on: false, prompt: "" },
    });
  });

  it("«ніколи» зберігається; вимкнений набір логотипів лишається набором логотипів", () => {
    expect(AssetSetRules.normalize({ name: "Logos", trigger: "never" }).trigger).toBe("never");
    expect(AssetSetRules.isLogoSet({ id: "lohotypy", name: "Логотипи", trigger: "never" })).toBe(true);
    expect(AssetSetRules.isLogoSet({ id: "brand", name: "Лого каналу", trigger: "always" })).toBe(false);
  });

  it("set.json, написаний руками й з помилками, не коштує набору", () => {
    const manifest = AssetSetRules.manifest(
      { name: "", trigger: "always", thumb: { on: true, prompt: " corner " }, aliases: { "openai.svg": ["GPT", "gpt", ""], "../x.svg": ["X"] } },
      "logos",
    );
    expect(manifest).toEqual({
      name: "logos",
      trigger: "always",
      scenes: { on: false, prompt: "" },
      thumb: { on: true, prompt: "corner" },
      aliases: { "openai.svg": ["GPT"], "x.svg": ["X"] },
      tags: {},
      categories: {},
    });
  });

  it("теги: малими літерами, без повторів і порожніх, не більше двох десятків", () => {
    expect(AssetSetRules.tags([" Страх ", "страх", "", 7, "Подив   і  шок"])).toEqual(["страх", "подив і шок"]);
    expect(AssetSetRules.tags("страх")).toEqual([]);
    expect(AssetSetRules.tags(Array.from({ length: 30 }, (_, i) => `t${i}`))).toHaveLength(20);
  });

  it("теги в set.json — за файлом, криві імена й порожні списки відкидаються", () => {
    const m = AssetSetRules.manifest(
      { name: "Меми", tags: { "drake.jpg": ["Вибір"], "fine.jpg": [], "notes.txt": ["x"], ".raster": ["x"] } },
      "memes",
    );
    expect(m.tags).toEqual({ "drake.jpg": ["вибір"] });
    expect(AssetSetRules.manifest({ name: "Логотипи" }, "logos").tags).toEqual({});
    // Категорії — за тим самим правилом.
    expect(AssetSetRules.manifest({ name: "Меми", categories: { "drake.jpg": ["Знаменитості", ""] } }, "memes").categories).toEqual({
      "drake.jpg": ["знаменитості"],
    });
  });

  it("назви з імені файлу й <title> SVG", () => {
    expect(AssetSetRules.autoAliases("nextdotjs.svg", "Next.js")).toEqual(["Next.js", "nextdotjs"]);
    expect(AssetSetRules.autoAliases("hugging-face.png", null)).toEqual(["hugging face"]);
  });
});

describe("SvgTone", () => {
  it("Simple Icons без кольору малює чорним — темний знак", () => {
    expect(SvgTone.of('<svg role="img" viewBox="0 0 24 24"><path d="M0 0"/></svg>')).toBe("dark");
    expect(SvgTone.of('<svg fill="#191919"><path d="M0 0"/></svg>')).toBe("dark");
  });

  it("тон — за яскравістю: білий і яскрава м'ята світлі, помаранчевий посередині", () => {
    expect(SvgTone.of('<svg fill="#ffffff"><path/></svg>')).toBe("light");
    // На білому тлі м'яту видно так само погано, як білий знак, — тому вона «світла».
    expect(SvgTone.of('<svg fill="#15F2D6"><path/></svg>')).toBe("light");
    expect(SvgTone.of('<svg fill="#E34F26"><path/></svg>')).toBe("color");
    expect(SvgTone.of('<svg><path fill="#000"/><path style="fill:#ff9900"/></svg>')).toBe("color");
  });

  it("fill-rule — не колір; назва з <title> — з розкодованими сутностями", () => {
    expect(SvgTone.of('<svg fill="#fff"><path fill-rule="evenodd"/></svg>')).toBe("light");
    expect(SvgTone.title("<svg><title>AT&amp;T</title></svg>")).toBe("AT&T");
  });
});
