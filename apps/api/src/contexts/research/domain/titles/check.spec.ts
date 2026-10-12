import { describe, expect, it } from "vitest";
import { TitleCheckRules } from "./check";

describe("оцінка назви — розбір відповіді", () => {
  it("рядки з мітками — в оцінку, списки й пораду", () => {
    const reply = TitleCheckRules.parse(
      [
        "SCORE: 7",
        "VERDICT: Основне є, але «за 5 хвилин» звіт не підтверджує.",
        "HAS: VRAM — 6 ГБ у XTTS v3",
        "HAS: Kokoro працює на CPU",
        "MISSING: замірів швидкості на ноутбуці немає",
        "FIX: Прибрати «за 5 хвилин»: «Kokoro vs XTTS: which local TTS fits your GPU»",
      ].join("\n"),
    );
    expect(reply).toEqual({
      score: 7,
      verdict: "Основне є, але «за 5 хвилин» звіт не підтверджує.",
      has: ["VRAM — 6 ГБ у XTTS v3", "Kokoro працює на CPU"],
      missing: ["замірів швидкості на ноутбуці немає"],
      fix: "Прибрати «за 5 хвилин»: «Kokoro vs XTTS: which local TTS fits your GPU»",
    });
  });

  it("розмітка, «7/10», мітка без тексту зі списком нижче, «—» замість поради", () => {
    const reply = TitleCheckRules.parse(
      "```\n**Score:** 9/10\n**Verdict:** Матеріалу досить.\n**HAS:**\n- перший факт\n- другий факт\nMISSING: —\nFIX: —\n```",
    );
    expect(reply).toEqual({ score: 9, verdict: "Матеріалу досить.", has: ["перший факт", "другий факт"], missing: [], fix: "" });
  });

  it("оцінка за межами шкали — до її країв; без числа — нічого", () => {
    expect(TitleCheckRules.parse("SCORE: 14")?.score).toBe(10);
    expect(TitleCheckRules.parse("SCORE: 0")?.score).toBe(1);
    expect(TitleCheckRules.parse("VERDICT: добре\nHAS: щось")).toBeNull();
  });

  it("промпт: назва, кут, довжина, матеріал і питання під основу", () => {
    const prompt = TitleCheckRules.prompt({
      basis: "research",
      title: "Kokoro beats XTTS on a laptop CPU",
      description: "Особистий тест на ноутбуці",
      targetSec: 600,
      refs: [],
      script: "",
      research: { name: "Local TTS.docx", text: "Kokoro runs on a CPU." },
    });
    expect(prompt).toContain("Title: Kokoro beats XTTS on a laptop CPU");
    expect(prompt).toContain("Angle — the brief the script will be written from: Особистий тест на ноутбуці");
    expect(prompt).toContain("Target length: 10 minutes");
    expect(prompt).toContain("<research>");
    expect(prompt).toContain("written from the research report above");
    expect(prompt).toContain("SCORE: <1-10>");

    const bare = TitleCheckRules.prompt({ basis: "title", title: "X", description: "", targetSec: null, refs: [], script: "" });
    expect(bare).toContain("(none — only the title)");
    expect(bare).toContain("No material was given");
    expect(bare).not.toContain("Target length");
  });
});
