/**
 * Чому OpenRouter відмовив — одним рядком із тіла помилки.
 *
 * Помилка перевірки запиту приходить JSON-рядком Zod — з нього досить
 * повідомлень із шляхами полів. Звичайний текст лишається як є.
 */
export function openRouterReason(payload: unknown): string {
  const error = (payload as { error?: { message?: unknown } | string } | null)?.error;
  const text = typeof error === "string" ? error : typeof error?.message === "string" ? error.message : null;
  if (!text) return "без пояснень";
  try {
    const issues = JSON.parse(text) as { path?: unknown[]; message?: string }[];
    if (Array.isArray(issues) && issues[0]?.message) {
      return issues.map((i) => `${(i.path ?? []).join(".")}: ${i.message}`).join("; ");
    }
  } catch {
    // Звичайний текст — так і лишається.
  }
  return text;
}
