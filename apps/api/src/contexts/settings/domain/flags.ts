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

export const FLAG_KEYS = {
  autoResumeOnLimit: "auto_resume_on_limit",
  logTalk: "log_talk",
  claudeAutoUpdate: "claude_auto_update",
} as const;

export type FlagName = keyof typeof FLAG_KEYS;

/**
 * У базі прапорець — це «1» або «0», а не JSON і не `true`.
 *
 * Рядка ще немає — значить, його ніхто не чіпав, і тоді діє типове значення
 * прапорця: у більшості це «вимкнено», але є й такі, що увімкнені від початку.
 */
export const readFlag = (raw: string | null, fallback = false): boolean =>
  raw === null ? fallback : raw === "1";

export const writeFlag = (on: boolean): string => (on ? "1" : "0");
