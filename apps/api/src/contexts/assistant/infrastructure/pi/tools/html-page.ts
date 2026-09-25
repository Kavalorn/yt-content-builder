/** Сторінка без розмітки: моделі потрібні слова, а не верстка. */
export class HtmlPage {
  static text(html: string): string {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<\/(p|div|section|article|li|h[1-6]|tr)>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  /** Опис із метатегу — єдине, що лишається від оболонки, яку малює JavaScript. */
  static metaDescription(html: string): string | null {
    for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
      if (!/\b(?:name|property)\s*=\s*["']?(?:og:)?description["'\s>]/i.test(tag)) continue;
      const content = /\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i.exec(tag);
      const value = (content?.[1] ?? content?.[2] ?? "").trim();
      if (value) return value;
    }
    return null;
  }
}
