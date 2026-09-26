export type FeedItem = {
  /** guid, id або посилання. */
  key: string;
  title: string;
  url: string;
  publishedAt: number;
  author: string | null;
};

/**
 * Найменший розбирач RSS і Atom, якого вистачає: чотири плоскі поля не варті
 * XML-пакета. Розбір поблажливий — береться перше, що схоже на потрібне; чого
 * не знайшли, того немає, і матеріал пропускається.
 */
export class RssParser {
  static items(xml: string): FeedItem[] {
    const items: FeedItem[] = [];
    for (const match of xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
      const body = match[2]!;
      const title = RssParser.tag(body, "title");
      const url = RssParser.link(body);
      if (!title || !url) continue;

      items.push({
        key: RssParser.tag(body, "guid") ?? RssParser.tag(body, "id") ?? url,
        title,
        url,
        // Краще показати новину сьогодні, ніж утратити її через стрічку без дат.
        publishedAt: RssParser.date(body) ?? Date.now(),
        author: RssParser.author(body),
      });
    }
    return items;
  }

  /** Назва самої стрічки стоїть перед першим матеріалом. */
  static title(xml: string): string | null {
    const head = xml.slice(0, xml.search(/<(item|entry)\b/i) + 1 || undefined);
    return RssParser.tag(head, "title");
  }

  private static unescape(text: string): string {
    return (
      text
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
        // Амперсанд — останнім: інакше він розшифрує щойно вставлені послідовності.
        .replace(/&amp;/g, "&")
        .trim()
    );
  }

  private static tag(xml: string, name: string): string | null {
    const match = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(xml);
    return match ? RssParser.unescape(match[1]!) : null;
  }

  /** У RSS посилання в тілі тега, в Atom — у `href`; з кількох беремо `alternate`. */
  private static link(xml: string): string | null {
    const body = RssParser.tag(xml, "link");
    if (body && /^https?:/i.test(body)) return body;

    let fallback: string | null = null;
    for (const match of xml.matchAll(/<link\b([^>]*)\/?>/gi)) {
      const attrs = match[1] ?? "";
      const href = /href\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
      if (!href) continue;
      const rel = /rel\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
      if (!rel || rel === "alternate") return RssParser.unescape(href);
      fallback ??= RssParser.unescape(href);
    }
    return fallback;
  }

  private static date(xml: string): number | null {
    for (const name of ["pubDate", "published", "updated", "dc:date"]) {
      const raw = RssParser.tag(xml, name);
      if (!raw) continue;
      const ts = Date.parse(raw);
      if (!Number.isNaN(ts)) return ts;
    }
    return null;
  }

  /** У Atom автор — `<author><name>X</name></author>`, у RSS — рядок. */
  private static author(xml: string): string | null {
    const raw = RssParser.tag(xml, "author") ?? RssParser.tag(xml, "dc:creator");
    if (!raw) return null;
    const name = RssParser.tag(raw, "name");
    if (name) return name;
    return raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || null;
  }
}
