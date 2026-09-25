import { describe, expect, it } from "vitest";
import { buildCommand } from "./claude-cli";

/**
 * Рядок команди `claude` — там, де «без інструментів» стає прапорцем.
 *
 * Помилку тут не видно ні в журналі, ні у відповіді: виклик без прапорця
 * працює так само, лише з оболонкою й записом на диск під рукою в моделі. Тому
 * перевіряється сам рядок.
 */
describe("команда claude", () => {
  it("порожній список інструментів — `--tools \"\"`, тобто жодного", () => {
    expect(buildCommand({ prompt: "", cwd: ".", tools: [] })).toContain('--tools ""');
  });

  it("без списку прапорця немає — діють типові інструменти", () => {
    expect(buildCommand({ prompt: "", cwd: "." })).not.toContain("--tools");
  });

  it("список — через кому, одним значенням", () => {
    expect(buildCommand({ prompt: "", cwd: ".", tools: ["Read", "Grep"] })).toContain('--tools "Read,Grep"');
  });

  it("налаштування — JSON у лапках, з тим самим екрануванням, що й решта", () => {
    const cmd = buildCommand({ prompt: "", cwd: ".", settings: { alwaysThinkingEnabled: false } });
    expect(cmd).toContain('--settings "{\\"alwaysThinkingEnabled\\":false}"');
    expect(buildCommand({ prompt: "", cwd: "." })).not.toContain("--settings");
  });
});
