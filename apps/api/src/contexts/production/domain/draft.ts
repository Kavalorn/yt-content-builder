/** Далі це вже не підпис, а цитата. */
const HINT_LIMIT = 160;

export class DraftLabels {
  /**
   * Чим підписати чернетку в списку: у тілі рівно те, що надіслала форма.
   * Текст озвучки скаже про відео більше за опис задуму.
   */
  static of(body: Record<string, unknown>): { title: string; hint: string } {
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    return {
      title: text(body.title).slice(0, 200),
      hint: (text(body.scriptText) || text(body.description) || text(body.refs)).replace(/\s+/g, " ").slice(0, HINT_LIMIT),
    };
  }
}
