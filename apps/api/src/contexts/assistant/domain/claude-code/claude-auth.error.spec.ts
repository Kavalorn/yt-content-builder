import { describe, expect, it } from "vitest";
import { ClaudeAuthError } from "./claude-auth.error";

/**
 * За цією перевіркою під помилкою кроку з'являється кнопка входу в Claude.
 * Тексти — дослівно ті, якими CLI падав на цій машині.
 */
describe("розпізнавання втраченого входу в Claude", () => {
  it("бачить протермінований OAuth і вихід з акаунта", () => {
    expect(ClaudeAuthError.matches("Failed to authenticate: OAuth session expired and could not be refreshed")).toBe(
      true,
    );
    expect(
      ClaudeAuthError.matches(
        'Failed to authenticate. API Error: 401 {"error":{"type":"authentication_error","message":"OAuth token has expired."}}',
      ),
    ).toBe(true);
    expect(ClaudeAuthError.matches("Invalid API key · Please run /login")).toBe(true);
    expect(ClaudeAuthError.matches("Not logged in. Run claude auth login to authenticate.")).toBe(true);
  });

  it("ліміт і чужі помилки — не про вхід", () => {
    expect(ClaudeAuthError.matches("Claude usage limit reached; resets 3pm")).toBe(false);
    expect(ClaudeAuthError.matches("401 User not found")).toBe(false);
    expect(ClaudeAuthError.matches("composition failed to render")).toBe(false);
  });
});
