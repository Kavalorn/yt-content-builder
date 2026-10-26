import { describe, expect, it } from "vitest";
import { BrandNames, BrandPrompt, BrandReply } from "./brand-logo";

/**
 * Бренди відео: модель називає, сервер шукає знак. Slug має збігатися з тим,
 * як іменує свої знаки Simple Icons, — інакше CDN відповість 404 на бренд,
 * який у нього є.
 */
describe("slug бренду", () => {
  it("як у Simple Icons", () => {
    expect(BrandNames.slug("Next.js")).toBe("nextdotjs");
    expect(BrandNames.slug("Hugging Face")).toBe("huggingface");
    expect(BrandNames.slug("C++")).toBe("cplusplus");
    expect(BrandNames.slug("AT&T")).toBe("atandt");
    expect(BrandNames.slug("Škoda")).toBe("skoda");
  });

  it("домен — без схеми, шляху й www; не домен — null", () => {
    expect(BrandNames.domain("https://www.OpenAI.com/research?x=1")).toBe("openai.com");
    expect(BrandNames.domain("skinanalytics.co.uk")).toBe("skinanalytics.co.uk");
    expect(BrandNames.domain("localhost")).toBeNull();
    expect(BrandNames.domain("not a domain")).toBeNull();
    expect(BrandNames.domain(42)).toBeNull();
  });
});

describe("відповідь моделі з брендами", () => {
  it("бере останній JSON і чистить поля", () => {
    const reply = `Ось бренди.
{"brands":[
  {"name":"OpenAI","aliases":["G P T"," "],"existing":null,"simpleIcons":["Open-AI"],"wikipedia":"OpenAI","domain":"https://openai.com/"},
  {"name":"NVIDIA","aliases":["NVIDIA"],"existing":"nvidia.svg","simpleIcons":[],"wikipedia":null,"domain":null}
]}`;
    expect(BrandReply.parse(reply)).toEqual([
      { name: "OpenAI", aliases: ["G P T"], existing: null, simpleIcons: ["openai"], wikipedia: "OpenAI", domain: "openai.com" },
      { name: "NVIDIA", aliases: ["NVIDIA"], existing: "nvidia.svg", simpleIcons: [], wikipedia: null, domain: null },
    ]);
  });

  it("той самий бренд двічі — один запис; без назви — геть", () => {
    const reply = `{"brands":[{"name":"Google"},{"name":"google"},{"name":"  "},{"aliases":["x"]}]}`;
    expect(BrandReply.parse(reply).map((b) => b.name)).toEqual(["Google"]);
  });

  it("немає JSON — немає брендів", () => {
    expect(BrandReply.parse("брендів немає")).toEqual([]);
  });

  it("промпт показує моделі бібліотеку й текст", () => {
    const prompt = BrandPrompt.build({
      title: "CNN vs LLM",
      script: "G P T six Astra lost.",
      library: [{ file: "nvidia.svg", aliases: ["NVIDIA"] }],
    });
    expect(prompt).toContain("- nvidia.svg — NVIDIA");
    expect(prompt).toContain("G P T six Astra lost.");
  });
});
