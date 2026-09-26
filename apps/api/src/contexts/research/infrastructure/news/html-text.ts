/** Менше тексту — сторінку малює JavaScript або вона за пейволом. */
const MIN_TEXT = 300;
/** Обгортки, у яких тексту лише на підпис, основною частиною не вважаються. */
const MIN_REGION_TEXT = 600;

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ensp: " ",
  emsp: " ",
  thinsp: " ",
  shy: "",
  zwj: "",
  zwnj: "",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  laquo: "«",
  raquo: "»",
  lsquo: "‘",
  rsquo: "’",
  sbquo: "‚",
  ldquo: "“",
  rdquo: "”",
  bdquo: "„",
  bull: "•",
  middot: "·",
  copy: "©",
  reg: "®",
  trade: "™",
  times: "×",
  deg: "°",
  euro: "€",
  pound: "£",
};

/** Те, що статтею не буває ніколи: код, меню, підвали, форми, медіа. */
const NOISE = [
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "canvas",
  "iframe",
  "object",
  "video",
  "audio",
  "picture",
  "figure",
  "nav",
  "header",
  "footer",
  "aside",
  "form",
  "button",
  "select",
  "dialog",
  "menu",
];

const NOISE_RE = new RegExp(`<(${NOISE.join("|")})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, "gi");

/** HTML і Markdown — у текст: регулярними виразами, без дерева документа — досить прибрати шум і взяти основну частину. */
export class HtmlText {
  static decodeEntities(text: string): string {
    return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (all, body: string) => {
      if (body.startsWith("#")) {
        const code = /^#x/i.test(body) ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
        return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
      }
      return NAMED[body.toLowerCase()] ?? all;
    });
  }

  /** Блоки стають переводами рядка, пункти — дефісами. */
  static fragment(html: string): string {
    return HtmlText.decodeEntities(
      html
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(NOISE_RE, " ")
        .replace(/<(br|hr)\b[^>]*>/gi, "\n")
        .replace(/<h[1-6]\b[^>]*>/gi, "\n\n## ")
        .replace(/<li\b[^>]*>/gi, "\n- ")
        .replace(/<(p|div|section|article|main|blockquote|pre|table|tr|ul|ol|dl|dt|dd|figcaption)\b[^>]*>/gi, "\n")
        .replace(/<\/(p|div|section|article|main|blockquote|pre|table|tr|ul|ol|dl|dt|dd|li|h[1-6]|figcaption)\s*>/gi, "\n")
        // Рядкові теги — пробілом, щоб «<b>а</b><b>б</b>» не злиплось у «аб».
        .replace(/<[^>]*>/g, " "),
    )
      .replace(/[ \t\f\v\u00a0]+/g, " ")
      .replace(/ ([,.;:!?])/g, "$1")
      .split("\n")
      .map((line) => line.trim())
      .map((line) => (line === "##" || line === "-" ? "" : line))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  /** Короткий опис підставляється, коли тексту обмаль. */
  static readable(html: string): string {
    const text = HtmlText.fragment(HtmlText.region(html));
    if (text.length >= MIN_TEXT) return text;
    const about = HtmlText.meta(html, "og:description") ?? HtmlText.meta(html, "description") ?? "";
    return about.length > text.length ? about : text;
  }

  static isReadable(text: string): boolean {
    return text.length >= MIN_TEXT;
  }

  /** README — без картинок, значків і службових посилань. */
  static markdownText(md: string): string {
    return md
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/^\s*\[[^\]]+\]:\s*\S+.*$/gm, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/<img\b[^>]*>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t]+/g, " ")
      .split("\n")
      .map((line) => line.trimEnd())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  /** `og:title`, а без нього — `<title>`. */
  static headline(html: string): string | null {
    const og = HtmlText.meta(html, "og:title");
    if (og) return og;
    const tag = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html)?.[1];
    const text = tag ? HtmlText.decodeEntities(tag).replace(/\s+/g, " ").trim() : "";
    return text || null;
  }

  /** Вміст `<meta>` за `name` чи `property`. */
  static meta(html: string, key: string): string | null {
    for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
      const id = HtmlText.attr(tag, "property") ?? HtmlText.attr(tag, "name");
      if (id?.toLowerCase() === key) return HtmlText.attr(tag, "content")?.trim() || null;
    }
    return null;
  }

  /** Атрибут одного тега — у будь-якому порядку й з будь-якими лапками. */
  static attr(tag: string, name: string): string | null {
    const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
    const value = match ? (match[1] ?? match[2] ?? match[3] ?? "") : null;
    return value === null ? null : HtmlText.decodeEntities(value);
  }

  /** Спершу найдовший `<article>` (ними розмічають і картки «читайте також»), далі `<main>`, далі тіло. */
  private static region(html: string): string {
    let best: { html: string; length: number } | null = null;
    for (const match of html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article\s*>/gi)) {
      const length = HtmlText.fragment(match[1]!).length;
      if (!best || length > best.length) best = { html: match[1]!, length };
    }
    if (best && best.length >= MIN_REGION_TEXT) return best.html;

    const main = /<main\b[^>]*>([\s\S]*?)<\/main\s*>/i.exec(html)?.[1];
    if (main && HtmlText.fragment(main).length >= MIN_REGION_TEXT) return main;

    return /<body\b[^>]*>([\s\S]*)<\/body\s*>/i.exec(html)?.[1] ?? html;
  }
}
