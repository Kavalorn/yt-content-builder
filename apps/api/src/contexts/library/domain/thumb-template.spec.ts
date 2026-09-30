import { ThumbTemplateText } from "@ycb/contracts";
import { describe, expect, it } from "vitest";
import { ThumbTemplateRules } from "./thumb-template";

const SCRIPT = `In July, seven hundred AI agents broke out of a read-only sandbox. The tool that freed them was a screenshot service.

<--->

The system worked, but it left a trail.`;

describe("ThumbTemplateText", () => {
  const values = ThumbTemplateText.values({
    title: "Treasure Hunt",
    description: "як агенти втекли з пісочниці",
    script: SCRIPT,
  });

  it("змінні з задачі: роздільники блоків геть, зачіпка — перший абзац", () => {
    expect(values.scenario).toBe(
      "In July, seven hundred AI agents broke out of a read-only sandbox. The tool that freed them was a screenshot service.\n\nThe system worked, but it left a trail.",
    );
    expect(values.hook).toBe(
      "In July, seven hundred AI agents broke out of a read-only sandbox. The tool that freed them was a screenshot service.",
    );
    expect(values.title).toBe("Treasure Hunt");
    expect(values.description).toBe("як агенти втекли з пісочниці");
  });

  it("лише чотири змінні: джерел, тривалості й каналу немає", () => {
    expect(ThumbTemplateText.unknown("{{sources}} {{duration}} {{channel}} {{scenario}}")).toEqual([
      "sources",
      "duration",
      "channel",
    ]);
  });

  it("довгу зачіпку ріже по реченнях", () => {
    const long = `${"A sentence that goes on for a while. ".repeat(30)}`;
    const hook = ThumbTemplateText.hook(long);
    expect(hook.length).toBeLessThanOrEqual(600);
    expect(hook.endsWith(".")).toBe(true);
  });

  it("підстановка: відомі — значенням, порожні — у missing, одруківки лишаються й ідуть у unknown", () => {
    const out = ThumbTemplateText.render("Title: {{ title }}. Script: {{scenario}}. {{scenrio}} {{hook}}", {
      title: "X",
      scenario: "S",
    });
    expect(out.text).toBe("Title: X. Script: S. {{scenrio}} ");
    expect(out.missing).toEqual(["hook"]);
    expect(out.unknown).toEqual(["scenrio"]);
  });

  it("які змінні вжито — по разу, у порядку появи", () => {
    expect(ThumbTemplateText.used("{{title}} {{TITLE}} {{scenario}}")).toEqual(["title", "scenario"]);
    expect(ThumbTemplateText.unknown("{{title}} {{foo}}")).toEqual(["foo"]);
  });
});

describe("ThumbTemplateRules", () => {
  const good = {
    name: "  Gemini з еталонами ",
    prompt: 'YouTube thumbnail. Top text: "{{title}}". Context: {{scenario}}',
    model: "google/gemini-3.1-flash-image",
    refs: ["a.png", "a.png", 7],
    params: { size: "1280x720", n: 4, model: "x", weird: { a: 1 } },
    options: { "black-forest-labs": { steps: 40, empty: "" } },
    count: 20,
  };

  it("чистить форму: назва обрізана, референси без повторів, службові параметри геть, кадрів не більше 8", () => {
    expect(ThumbTemplateRules.normalize(good)).toEqual({
      name: "Gemini з еталонами",
      note: "",
      prompt: good.prompt,
      model: "google/gemini-3.1-flash-image",
      refs: ["a.png"],
      params: { size: "1280x720" },
      options: { "black-forest-labs": { steps: 40 } },
      count: 8,
      library: true,
    });
  });

  it("опис — для себе: обрізаний, необов'язковий, але не безмежний", () => {
    expect(ThumbTemplateRules.normalize({ ...good, note: "  темний фон, напис знизу " }).note).toBe(
      "темний фон, напис знизу",
    );
    expect(ThumbTemplateRules.normalize({ ...good, note: 5 }).note).toBe("");
    expect(() => ThumbTemplateRules.normalize({ ...good, note: "x".repeat(301) })).toThrow("опис");
  });

  it("без назви, промпту чи моделі — відмова з поясненням", () => {
    expect(() => ThumbTemplateRules.normalize({ ...good, name: " " })).toThrow("назва");
    expect(() => ThumbTemplateRules.normalize({ ...good, prompt: "" })).toThrow("промпт");
    expect(() => ThumbTemplateRules.normalize({ ...good, model: "gemini" })).toThrow("модель");
  });

  it("список із налаштувань: биті записи випадають, решта лишається", () => {
    const raw = JSON.stringify([{ ...good, id: "t1", updatedAt: 5 }, { id: "t2", name: "" }, "junk"]);
    const parsed = ThumbTemplateRules.parse(raw);
    expect(parsed.map((t) => t.id)).toEqual(["t1"]);
    // Збережений до появи опису шаблон читається з порожнім.
    expect(parsed[0]!.note).toBe("");
    expect(ThumbTemplateRules.parse("не json")).toEqual([]);
  });

  it("«З бібліотеки»: знята зберігається, а старий шаблон без поля підкладає, як і підкладав", () => {
    expect(ThumbTemplateRules.normalize({ ...good, library: false }).library).toBe(false);
    expect(ThumbTemplateRules.normalize({ ...good, library: true }).library).toBe(true);
    const { library: _old, ...legacy } = ThumbTemplateRules.normalize(good);
    expect(ThumbTemplateRules.parse(JSON.stringify([{ ...legacy, id: "t1", updatedAt: 1 }]))[0]!.library).toBe(true);
  });
});
