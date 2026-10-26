/**
 * Прапорці, які правлять з інтерфейсу, а не з конфігу.
 *
 * Усі про поведінку, а не про вигляд: доробляти відео після ліміту моделі чи
 * лишити його стояти, чи писати в журнал те, що модель проговорює по ходу
 * роботи, і чи оновлювати Claude Code самостійно, коли вийшла модель, якої він
 * ще не знає.
 *
 * Ключі — рядки в базі, які пережили кілька переписувань коду, тому назви тут
 * саме такі, якими вони лежать у таблиці.
 */

const FLAG_KEYS = {
  autoResumeOnLimit: "auto_resume_on_limit",
  logTalk: "log_talk",
  claudeAutoUpdate: "claude_auto_update",
  /** Крок мініатюри з шаблоном у режимі `авто`: Клод перевіряє напис на кадрах. */
  thumbClaudeCheck: "thumb_claude_check",
  /** Крок сценарію: матеріалу замало на довжину — модель сама добирає першоджерела. */
  scriptFindSources: "script_find_sources",
} as const;

export type FlagName = keyof typeof FLAG_KEYS;

/** У базі прапорець — «1» або «0»; рядка ще немає — діє типове значення прапорця. */
export class Flags {
  static key(name: FlagName): string {
    return FLAG_KEYS[name];
  }

  static parse(raw: string | null, fallback = false): boolean {
    return raw === null ? fallback : raw === "1";
  }

  static serialize(on: boolean): string {
    return on ? "1" : "0";
  }
}
