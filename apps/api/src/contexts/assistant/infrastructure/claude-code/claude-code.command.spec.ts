import { describe, expect, it } from "vitest";
import { ClaudeCodeCommand } from "./claude-code.command";

/**
 * Рядок команди `claude` — там, де «без інструментів» стає прапорцем.
 *
 * Помилку тут не видно ні в журналі, ні у відповіді: виклик без прапорця
 * працює так само, лише з оболонкою й записом на диск під рукою в моделі. Тому
 * перевіряється сам рядок.
 */
describe("команда claude", () => {
  it("порожній список інструментів — `--tools \"\"`, тобто жодного", () => {
    expect(ClaudeCodeCommand.build({ tools: [] })).toContain('--tools ""');
  });

  it("без списку прапорця немає — діють типові інструменти", () => {
    expect(ClaudeCodeCommand.build({})).not.toContain("--tools");
  });

  it("список — через кому, одним значенням", () => {
    expect(ClaudeCodeCommand.build({ tools: ["Read", "Grep"] })).toContain('--tools "Read,Grep"');
  });

  it("налаштування — JSON у лапках, з тим самим екрануванням, що й решта", () => {
    const cmd = ClaudeCodeCommand.build({ settings: { alwaysThinkingEnabled: false } });
    expect(cmd).toContain('--settings "{\\"alwaysThinkingEnabled\\":false}"');
    expect(ClaudeCodeCommand.build({})).not.toContain("--settings");
  });
});
