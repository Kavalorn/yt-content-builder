import { settingsService } from "../../settings/public-api";

/**
 * Відібрані підкладки — одна добірка на все господарство.
 *
 * Не в задачі, а поруч із бібліотекою: відбирають раз, на сторінці музики, і
 * далі кожна нова задача успадковує цей список. Задача, яка вже створена,
 * тримає власну копію — інакше правка добірки міняла б музику у відео, яке
 * вже наполовину зроблене.
 *
 * Лежить у наскрізних налаштуваннях, бо це саме налаштування, а не каталог:
 * самі треки живуть файлами на диску, а тут лише вибір із них.
 */

const KEY = "music_pool";

export function musicPool(): string[] {
  try {
    const parsed = JSON.parse(settingsService.get(KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === "string") : [];
  } catch {
    // Зіпсований рядок — це порожня добірка, а не падіння сторінки музики.
    return [];
  }
}

export function setMusicPool(paths: string[]): void {
  settingsService.set(KEY, JSON.stringify(paths));
}
