import { describe, expect, it } from "vitest";
import { LimitError } from "./limit.error";

/**
 * За цією перевіркою вирішується, чи задача чекатиме відновлення лімітів, чи
 * просто ляже як помилка. Формат тексту ніде не обіцяний — його пише CLI, —
 * тож розбір навмисно всеїдний.
 *
 * Зворотний бік усеїдності теж описаний тут: слово «quota» в чужій помилці
 * (наприклад, від YouTube) теж зарахується за ліміт. Ціна помилки несиметрична
 * — зайве очікування дешевше за втрачену годину роботи, — але знати про це
 * треба, тому випадок зафіксовано тестом, а не забуто.
 */
describe("розпізнавання ліміту моделі", () => {
  it("бачить типові формулювання", () => {
    expect(LimitError.matches("Claude usage limit reached")).toBe(true);
    expect(LimitError.matches("5-hour session limit reached; resets 3pm")).toBe(true);
    expect(LimitError.matches("rate limit exceeded")).toBe(true);
  });

  it("не бачить ліміту там, де його немає", () => {
    expect(LimitError.matches("ENOENT: no such file or directory")).toBe(false);
    expect(LimitError.matches("composition failed to render")).toBe(false);
  });

  it("чужа згадка про квоту теж зараховується — це відома ціна всеїдності", () => {
    expect(LimitError.matches("youtube quota exceeded")).toBe(true);
  });
});
