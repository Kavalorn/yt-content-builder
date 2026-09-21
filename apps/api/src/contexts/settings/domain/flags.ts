/**
 * Прапорці, які правлять з інтерфейсу, а не з конфігу.
 *
 * Їх два, і обидва про поведінку конвеєра, а не про вигляд: доробляти відео
 * після ліміту моделі чи лишити його стояти, і чи писати в журнал те, що
 * модель проговорює по ходу роботи.
 *
 * Ключі — рядки в базі, які пережили кілька переписувань коду, тому назви тут
 * саме такі, якими вони лежать у таблиці.
 */

export const FLAG_KEYS = {
  autoResumeOnLimit: "auto_resume_on_limit",
  logTalk: "log_talk",
} as const;

export type FlagName = keyof typeof FLAG_KEYS;

/** У базі прапорець — це «1» або «0», а не JSON і не `true`. */
export const readFlag = (raw: string | null): boolean => raw === "1";

export const writeFlag = (on: boolean): string => (on ? "1" : "0");
