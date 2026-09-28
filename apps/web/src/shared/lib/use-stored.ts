import { useState } from "react";

/**
 * Поле, яке пам'ятає вкладка: вибір моделі, промпт, текст у пісочницях.
 *
 * Це зручність, а не стан: приватне вікно чи заповнене сховище просто нічого
 * не пам'ятають, і сторінка від цього не ламається.
 */
export const readStored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const writeStored = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Приватне вікно — просто не пам'ятаємо.
  }
};

export function useStored(key: string, fallback: string) {
  const [value, setValue] = useState(() => readStored(key) ?? fallback);
  const set = (next: string) => {
    setValue(next);
    writeStored(key, next);
  };
  return [value, set] as const;
}
