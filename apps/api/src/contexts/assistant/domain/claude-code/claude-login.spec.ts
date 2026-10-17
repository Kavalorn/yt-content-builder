import { describe, expect, it } from "vitest";
import { ClaudeLoginOutput } from "./claude-login";

/**
 * Вивід `claude auth login` 2.1.280. Посилання CLI друкує гіперпосиланням
 * термінала — навіть у трубу, — тож розбір мусить пройти крізь OSC 8.
 */
const AUTH_URL =
  "https://claude.com/cai/oauth/authorize?code=true&client_id=abc&response_type=code&redirect_uri=https%3A%2F%2Fplatform.claude.com%2Foauth%2Fcode%2Fcallback&state=xyz";

describe("вивід claude auth login", () => {
  it("посилання — і голим текстом, і всередині OSC 8", () => {
    expect(ClaudeLoginOutput.urlOf(`If the browser didn't open, visit: ${AUTH_URL}`)).toBe(AUTH_URL);
    expect(
      ClaudeLoginOutput.urlOf(`If the browser didn't open, visit: \x1b]8;;${AUTH_URL}\x07${AUTH_URL}\x1b]8;;\x07`),
    ).toBe(AUTH_URL);
    expect(ClaudeLoginOutput.urlOf("Opening browser to sign in…")).toBeNull();
  });

  it("код приймається лише цілим — з частиною після #", () => {
    expect(ClaudeLoginOutput.isCode(" abc123#state456 ")).toBe(true);
    expect(ClaudeLoginOutput.isCode("abc123")).toBe(false);
    expect(ClaudeLoginOutput.isCode("abc123#")).toBe(false);
  });

  it("причина відмови — з «Login failed», без запрошень", () => {
    const output = `Opening browser to sign in…\nIf the browser didn't open, visit: ${AUTH_URL}\nPaste code here if prompted > \nLogin failed: Request failed with status code 400\n`;
    expect(ClaudeLoginOutput.failureOf(output)).toBe("Request failed with status code 400");
    expect(ClaudeLoginOutput.failureOf("Opening browser to sign in…\n")).toBe("CLI вийшов без пояснень");
  });
});
