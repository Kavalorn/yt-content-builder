import { describe, expect, it } from "vitest";
import { LimitError } from "../../domain/limits/limit.error";
import { ClaudeStreamReader } from "./claude-stream.reader";

/**
 * Потік stream-json такий, як його друкує Claude Code: виклик інструмента
 * приходить у репліці асистента з `id`, а його результат — у репліці
 * «користувача» з `tool_use_id` і `is_error`.
 */

const line = (event: object) => JSON.stringify(event);
const EXIT = { code: 0, stdout: "", stderr: "" };

describe("потік claude", () => {
  it("відмова й успіх інструмента — кожен до свого виклику, з текстом", () => {
    const seen: { name: string; input: unknown; ok: boolean; text: string }[] = [];
    const reader = new ClaudeStreamReader({
      onToolResult: (name, input, result) => seen.push({ name, input, ...result }),
    });

    reader.readLine(
      line({
        type: "assistant",
        message: {
          content: [
            { type: "tool_use", id: "t1", name: "WebFetch", input: { url: "https://mimo.example/v2-6" } },
            { type: "tool_use", id: "t2", name: "WebFetch", input: { url: "https://blog.example/ok" } },
          ],
        },
      }),
    );
    reader.readLine(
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
    );

    expect(seen).toEqual([
      { name: "WebFetch", input: { url: "https://mimo.example/v2-6" }, ok: false, text: "Request failed with status code 404" },
      { name: "WebFetch", input: { url: "https://blog.example/ok" }, ok: true, text: "Стаття про нову модель." },
    ]);
  });

  it("текст результату — рядком або з частин", () => {
    expect(ClaudeStreamReader.toolResultText("  рядок ")).toBe("рядок");
    expect(ClaudeStreamReader.toolResultText([{ type: "text", text: "а" }, { type: "image" }, { type: "text", text: "б" }])).toBe(
      "аб",
    );
    expect(ClaudeStreamReader.toolResultText(undefined)).toBe("");
  });

  it("підсумок — з події `result`, модель — з потоку", () => {
    const reader = new ClaudeStreamReader();
    reader.readLine(line({ type: "assistant", message: { model: "claude-sonnet-5", content: [] } }));
    reader.readLine("{ обрізаний рядок");
    reader.readLine(
      line({
        type: "result",
        is_error: false,
        result: "готово",
        total_cost_usd: 0.12,
        num_turns: 3,
        session_id: "s1",
        usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 7 },
      }),
    );

    expect(reader.result(EXIT)).toMatchObject({
      result: "готово",
      costUsd: 0.12,
      numTurns: 3,
      sessionId: "s1",
      model: "claude-sonnet-5",
      usage: { input: 10, output: 5, cacheWrite: 0, cacheRead: 7 },
    });
  });

  it("помилка про ліміт у потоці — `LimitError`, а не поломка", () => {
    const reader = new ClaudeStreamReader();
    reader.readLine(line({ type: "result", is_error: true, result: "Claude usage limit reached|1787412345" }));
    expect(() => reader.result(EXIT)).toThrow(LimitError);
  });

  it("ліміти підписки з `rate_limit_event` — слухачу, а не в результат", () => {
    const seen: unknown[] = [];
    const reader = new ClaudeStreamReader({ onRateLimit: (info) => seen.push(info) });
    const info = { status: "allowed", unifiedWindows: { five_hour: { utilization: 0.33, resetsAt: 1790606400 } } };
    reader.readLine(line({ type: "rate_limit_event", rate_limit_info: info, session_id: "s1" }));
    expect(seen).toEqual([info]);
  });

  it("без події `result` — помилка з хвостом stderr", () => {
    expect(() => new ClaudeStreamReader().result({ code: 1, stdout: "", stderr: "boom" })).toThrow("boom");
  });
});
