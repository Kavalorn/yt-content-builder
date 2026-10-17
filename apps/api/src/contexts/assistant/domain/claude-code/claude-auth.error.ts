import { claudeSignedOut } from "@ycb/contracts";

/**
 * Claude Code втратив вхід в акаунт. Ні повтор, ні очікування тут не
 * допоможуть — лише новий вхід, і його можна зробити з вебу.
 */
export class ClaudeAuthError extends Error {
  override name = "ClaudeAuthError";

  static matches(text: string): boolean {
    return claudeSignedOut(text);
  }
}
