import { describe, expect, it } from "vitest";
import { ScriptBlocks } from "./script-blocks";

/**
 * Правка фрагмента озвучки лягає в сценарій: блок k — це чанк k. Решта файлу
 * мусить лишитись байт у байт, інакше зміниться текст сусідніх чанків — і
 * сервіс озвучки перегенерує й їх.
 */
describe("блоки сценарію", () => {
  const SCRIPT = "First block.\n\nSecond paragraph.\n<--->\n\nSecond block.\n\n<---->\nThird block.\n";

  it("ріже так само, як чанкер: межа — рядок із риски, довшу теж приймає", () => {
    expect(ScriptBlocks.of(SCRIPT)).toEqual(["First block.\n\nSecond paragraph.", "Second block.", "Third block."]);
  });

  it("замінює лише текст блоку — межі й порожні рядки навколо як були", () => {
    const next = ScriptBlocks.replace(SCRIPT, 1, "  Rewritten block.\n");
    expect(next).toBe("First block.\n\nSecond paragraph.\n<--->\n\nRewritten block.\n\n<---->\nThird block.\n");
    expect(ScriptBlocks.replace(SCRIPT, 2, "New end.")).toBe(
      "First block.\n\nSecond paragraph.\n<--->\n\nSecond block.\n\n<---->\nNew end.\n",
    );
  });

  it("порожній блок не рахується — номер той самий, що в чанкера", () => {
    const text = "<--->\nOnly.\n<--->\n\n<--->\nLast.";
    expect(ScriptBlocks.of(text)).toEqual(["Only.", "Last."]);
    expect(ScriptBlocks.replace(text, 1, "Changed.")).toBe("<--->\nOnly.\n<--->\n\n<--->\nChanged.");
  });

  it("блоку з таким номером немає — помилка, а не мовчки дописаний кінець", () => {
    expect(() => ScriptBlocks.replace(SCRIPT, 3, "x")).toThrow(RangeError);
  });
});
