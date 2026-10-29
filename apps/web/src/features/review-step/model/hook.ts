/**
 * Перший рядок опису — обіцянка під плеєром.
 *
 * «Опис і теги» дає кілька варіантів, а опис складає з першого. Обрати інший —
 * це замінити верхній рядок у тексті, що вже стоїть у полі: решту опису
 * (пошту, таймкоди, джерела) людина могла правити, і чіпати її не можна.
 */

/**
 * Рядки, з яких починаються блоки, що опис складає сам. Якщо текст
 * починається з такого, обіцянки нагорі вже немає: варіант стає перед ним,
 * а не замість заголовка.
 */
const OWN_BLOCK = /^(Business Inquiries:|⏱️ Timestamps|🔗Sources|#\S)/u;

/** Верхній рядок опису — той, що зараз стоїть на місці обіцянки. */
export function hookOf(description: string): string {
  const text = description.trimStart();
  const first = text.split("\n", 1)[0]!.trim();
  return OWN_BLOCK.test(first) ? "" : first;
}

/** Опис з іншим верхнім рядком. */
export function withHook(description: string, hook: string): string {
  const text = description.trimStart();
  if (!text) return hook;
  const end = text.indexOf("\n");
  const first = end < 0 ? text : text.slice(0, end);
  if (OWN_BLOCK.test(first.trim())) return `${hook}\n\n${text}`;
  return end < 0 ? hook : hook + text.slice(end);
}
