import { HtmlText } from "./html-text";

export const TECHMEME = /^https?:\/\/(?:www\.)?techmeme\.com\//i;

/** Слова, з яких нічого не видно: без них збіг заголовка з адресою — лише шум. */
const STOP = new Set(
  "the and for with from that this what why how can its are was were has have will into about over after new news".split(" "),
);

/**
 * Кластер Techmeme: від якоря новини (`#a260925p1`) до наступного. Перше
 * посилання — сама стаття; решта — та сама новина деінде, за тим, скільки слів
 * заголовка є в адресі: у «More:» Techmeme кладе й суміжне, а підміняти треба
 * саме цю новину, а не сусідню.
 */
export class TechmemeCluster {
  static links(html: string, anchor: string): string[] {
    const block = TechmemeCluster.block(html, anchor);
    if (block === null) return [];

    const [first, ...more] = TechmemeCluster.articleLinks(block);
    if (!first) return [];

    const headline = /<a\b[^>]*class\s*=\s*["']?ourh["']?[^>]*>([\s\S]*?)<\/a>/i.exec(block)?.[1] ?? "";
    const topic = TechmemeCluster.words(HtmlText.fragment(headline));
    const overlap = (url: string) => [...TechmemeCluster.words(TechmemeCluster.path(url))].filter((w) => topic.has(w)).length;

    const ranked = more
      .map((url, i) => ({ url, i, score: overlap(url) }))
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .map((m) => m.url);
    return [first, ...ranked];
  }

  private static block(html: string, anchor: string): string | null {
    const start = html.search(new RegExp(`<a\\s+name\\s*=\\s*["']?${anchor}["'\\s>]`, "i"));
    if (start < 0) return null;
    const rest = html.slice(start + 1);
    const end = rest.search(/<a\s+name\s*=/i);
    return end < 0 ? rest.slice(0, 20_000) : rest.slice(0, end);
  }

  /** Головні сторінки видань (підпис «Reuters:») — не стаття. */
  private static articleLinks(block: string): string[] {
    const links: string[] = [];
    for (const [tag] of block.matchAll(/<a\b[^>]*>/gi)) {
      const href = HtmlText.attr(tag, "href");
      if (!href || !/^https?:\/\//i.test(href) || TECHMEME.test(href)) continue;
      try {
        if (new URL(href).pathname.replace(/\/+$/, "") === "") continue;
      } catch {
        continue;
      }
      if (!links.includes(href)) links.push(href);
    }
    return links;
  }

  private static path(url: string): string {
    try {
      return decodeURIComponent(new URL(url).pathname);
    } catch {
      return url;
    }
  }

  /** Змістовні слова: латиниця й цифри, від трьох літер, без апострофів. */
  private static words(text: string): Set<string> {
    const found = text.toLowerCase().replace(/['’]/g, "").match(/[a-z0-9]+/g) ?? [];
    return new Set(found.filter((w) => w.length > 2 && !STOP.has(w)));
  }
}
