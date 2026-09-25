import { describe, expect, it, vi } from "vitest";
import { runClaude, toolResultText } from "./claude-cli";

/**
 * Результат інструмента з потоку CLI.
 *
 * Процес підмінений: справжній `claude` тут не запускається. Потік — рядки
 * stream-json такі, як їх друкує Claude Code: виклик інструмента приходить у
 * репліці асистента з `id`, а його результат — у репліці «користувача» з
 * `tool_use_id` і `is_error`.
 */

const proc = vi.hoisted(() => ({ lines: [] as string[] }));
vi.mock("../../../../platform/process", async (original) => ({
  ...(await original<object>()),
  run: vi.fn(async (_cmd: string, _args: unknown, opts: { onStdout?: (line: string) => void }) => {
    for (const line of proc.lines) opts.onStdout?.(line);
    return { code: 0, stdout: "", stderr: "" };
  }),
}));

const line = (event: object) => JSON.stringify(event);

describe("результат інструмента в CLI", () => {
  it("відмова й успіх — кожен до свого виклику, з текстом", async () => {
    proc.lines = [
      line({
        type: "assistant",
        message: {
          content: [
            { type: "tool_use", id: "t1", name: "WebFetch", input: { url: "https://mimo.example/v2-6" } },
            { type: "tool_use", id: "t2", name: "WebFetch", input: { url: "https://blog.example/ok" } },
          ],
        },
      }),
      line({
        type: "user",
        message: {
          content: [
            { type: "tool_result", tool_use_id: "t1", is_error: true, content: "Request failed with status code 404" },
            { type: "tool_result", tool_use_id: "t2", content: [{ type: "text", text: "Стаття про нову модель." }] },
            { type: "tool_result", tool_use_id: "чужий", content: "без виклику — пропускається" },
          ],
        },
      }),
      line({ type: "result", subtype: "success", is_error: false, result: "готово", total_cost_usd: 0, usage: {} }),
    ];

    const seen: { name: string; input: unknown; ok: boolean; text: string }[] = [];
    await runClaude({
      prompt: "x",
      cwd: process.cwd(),
      onToolResult: (name, input, result) => seen.push({ name, input, ...result }),
    });

    expect(seen).toEqual([
      { name: "WebFetch", input: { url: "https://mimo.example/v2-6" }, ok: false, text: "Request failed with status code 404" },
      { name: "WebFetch", input: { url: "https://blog.example/ok" }, ok: true, text: "Стаття про нову модель." },
    ]);
  });

  it("текст результату — рядком або з частин", () => {
    expect(toolResultText("  рядок ")).toBe("рядок");
    expect(toolResultText([{ type: "text", text: "а" }, { type: "image" }, { type: "text", text: "б" }])).toBe("аб");
    expect(toolResultText(undefined)).toBe("");
  });
});
