/**
 * Справжній динамічний імпорт із CommonJS-збірки.
 *
 * Сервер збирається в CommonJS (`nest build` через swc), а пакети pi —
 * ESM-only. Звичайний `await import(...)` у такій збірці swc переписує на
 * `require`, і пакет не завантажується взагалі: `require()` бачить ESM-модуль і
 * здається. Виклик через `new Function` компілятор не чіпає, бо для нього це
 * рядок, — і в рантаймі Node виконує нормальний імпорт ESM.
 *
 * Тримається окремим файлом, щоб цей фокус був один на весь застосунок і мав
 * поруч пояснення, навіщо він.
 */
export async function importEsm<T = unknown>(spec: string): Promise<T> {
  try {
    return await (new Function("s", "return import(s)") as (s: string) => Promise<T>)(spec);
  } catch (error) {
    // Під vitest у функції, зібраної з рядка, немає контексту імпорту — модулі
    // там вантажить Vite, і звичайний `import()` працює саме так, як треба.
    // У зібраному сервері ця гілка недосяжна: там спрацьовує перша.
    const message = error instanceof Error ? error.message : String(error);
    if (!/dynamic import callback/i.test(message)) throw error;
    return (await import(/* @vite-ignore */ spec)) as T;
  }
}
