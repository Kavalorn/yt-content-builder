/** Переклад поста українською: що питати в моделі й як читати відповідь. */

export type TranslationSource = {
  name: string;
  handle: string;
  text: string;
  quote: { name: string; text: string } | null;
};

export type TranslationParts = { text: string; quote: string | null };

const POST_MARK = "[ПОСТ]";
const QUOTE_MARK = "[ЦИТАТА]";

const RULES = [
  "Перекладай природною українською для читача, який знається на ШІ й IT; тон автора зберігай — жарт лишається жартом.",
  "Не перекладай посилання, @імена, #хештеги, код, назви моделей, продуктів і компаній (GPT, Claude, Gemini, Opus…) і терміни, які в українському IT кажуть англійською.",
  "Зберігай абзаци, переноси рядків, списки й емодзі.",
  "Без пояснень, приміток і лапок навколо — лише переклад.",
];

export class PostTranslation {
  static prompt(post: TranslationSource): string {
    const head = [`Переклади українською пост із X від ${post.name} (@${post.handle}).`, "", ...RULES.map((r) => `- ${r}`), ""];
    if (!post.quote) {
      return [...head, "Відповідай лише перекладом.", "", "Пост:", "<<<", post.text, ">>>"].join("\n");
    }
    return [
      ...head,
      "У пості процитовано пост іншої людини. Переклади обидва й відповідай рівно в такій формі:",
      POST_MARK,
      "переклад поста",
      QUOTE_MARK,
      "переклад цитати",
      "",
      "Пост:",
      "<<<",
      post.text,
      ">>>",
      "",
      `Процитований пост (${post.quote.name}):`,
      "<<<",
      post.quote.text,
      ">>>",
    ].join("\n");
  }

  /**
   * Відповідь моделі — у переклад. Позначки й ограду `<<< >>>` модель часом
   * повторює — їх геть. Без позначки цитати, коли вона мала бути, — увесь
   * текст іде як переклад поста, а цитата лишається неперекладеною: краще
   * половина, ніж відмова. Порожньо — `null`.
   */
  static parse(answer: string, hasQuote: boolean): TranslationParts | null {
    const clean = (s: string) =>
      s
        .replace(/^\s*<<<\s*\n?/, "")
        .replace(/\n?\s*>>>\s*$/, "")
        .trim();
    const body = answer.trim().replace(/^\[ПОСТ\]\s*/i, "");
    const at = hasQuote ? body.indexOf(QUOTE_MARK) : -1;
    const text = clean(at >= 0 ? body.slice(0, at) : body);
    if (!text) return null;
    const quote = at >= 0 ? clean(body.slice(at + QUOTE_MARK.length)) || null : null;
    return { text, quote };
  }
}
