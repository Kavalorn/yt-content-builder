/** Далі це вже не підпис, а цитата. */
const HINT_LIMIT = 160;

export class DraftLabels {
  /**
   * Чим підписати чернетку в списку: у тілі рівно те, що надіслала форма.
   * Текст озвучки скаже про відео більше за опис задуму.
   */
  static of(body: Record<string, unknown>): { title: string; hint: string } {
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    // Звіт дослідження — ім'ям файлу: його текст чужий, а не задум цього відео.
    const research = body.research && typeof body.research === "object" ? text((body.research as { name?: unknown }).name) : "";
    return {
      title: text(body.title).slice(0, 200),
      hint: (text(body.scriptText) || text(body.description) || text(body.refs) || research)
        .replace(/\s+/g, " ")
        .slice(0, HINT_LIMIT),
    };
  }
}
