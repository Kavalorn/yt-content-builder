/**
 * Найменший розбирач RSS і Atom, якого вистачає.
 *
 * Залежності тут немає з тієї ж причини, що й у `youtube.ts`: цілий XML-пакет
 * заради чотирьох полів — назви, посилання, дати й ідентифікатора — це
 * несумірний обмін. Стрічки, на відміну від HTML, за двадцять років майже не
 * змінились, і те, що тут потрібно, лежить у них плоско.
 *
 * Розбір навмисно поблажливий: у справжніх стрічках трапляється все — CDATA,
 * атрибути в довільному порядку, Atom із посиланням в атрибуті замість тіла.
 * Тому не намагаємось валідувати, а беремо перше, що схоже на потрібне; чого
 * не знайшли — того немає, і матеріал просто пропускається.
 */

export type FeedItem = {
  /** Стабільний ідентифікатор: guid, id або посилання. */
  key: string;
  title: string;
  url: string;
  publishedAt: number;
  author: string | null;
};

/** `&amp;` і подібне — у стрічках цього повно, а в назву воно їде як є. */
function unescape(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    // Амперсанд — останнім: інакше він розшифрує щойно вставлені послідовності.
    .replace(/&amp;/g, "&")
    .trim();
}

/** Вміст першого такого тега. Атрибути на ньому дозволені й ігноруються. */
function tag(xml: string, name: string): string | null {
  const match = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(xml);
  return match ? unescape(match[1]!) : null;
}

/**
 * Посилання в Atom живе в атрибуті `href`, у RSS — у тілі тега.
 *
 * В Atom буває кілька `<link>`: `alternate` веде на саму статтю, `self` — на
 * стрічку. Беремо той, що без `rel`, або з `rel="alternate"`.
 */
function link(xml: string): string | null {
  const body = tag(xml, "link");
  if (body && /^https?:/i.test(body)) return body;

  const atom = /<link\b([^>]*)\/?>/gi;
  let fallback: string | null = null;

  for (const match of xml.matchAll(atom)) {
    const attrs = match[1] ?? "";
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    if (!href) continue;

    const rel = /rel\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    if (!rel || rel === "alternate") return unescape(href);
    fallback ??= unescape(href);
  }

  return fallback;
}

/** Дати в стрічках бувають і RFC 822, і ISO — `Date.parse` розуміє обидві. */
function when(xml: string): number | null {
  for (const name of ["pubDate", "published", "updated", "dc:date"]) {
    const raw = tag(xml, name);
    if (!raw) continue;
    const ts = Date.parse(raw);
    if (!Number.isNaN(ts)) return ts;
  }
  return null;
}

/**
 * Автор — і тут RSS з Atom розходяться найнеприємніше.
 *
 * У RSS це рядок, у Atom — вкладена структура: `<author><name>X</name></author>`.
 * Без цієї перевірки в поле їде разом із тегом, і стрічка arXiv показує
 * «&lt;name&gt;Zhaochen Yu&lt;/name&gt;» замість імені.
 */
function author(xml: string): string | null {
  const raw = tag(xml, "author") ?? tag(xml, "dc:creator");
  if (!raw) return null;

  const name = tag(raw, "name");
  if (name) return name;

  // Тегів не було, але могло лишитись щось на кшталт email — беремо як є.
  return raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || null;
}

export function parseFeed(xml: string): FeedItem[] {
  const items: FeedItem[] = [];

  for (const match of xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    const body = match[2]!;

    const title = tag(body, "title");
    const url = link(body);
    if (!title || !url) continue;

    items.push({
      key: tag(body, "guid") ?? tag(body, "id") ?? url,
      title,
      url,
      // Без дати вважаємо, що побачили щойно: краще показати новину сьогодні,
      // ніж утратити її через стрічку, яка не проставляє час.
      publishedAt: when(body) ?? Date.now(),
      author: author(body),
    });
  }

  return items;
}

/** Назва самої стрічки — щоб не змушувати вигадувати її руками при додаванні. */
export function feedTitle(xml: string): string | null {
  // Заголовок каналу стоїть перед першим матеріалом; шукати далі немає сенсу.
  const head = xml.slice(0, xml.search(/<(item|entry)\b/i) + 1 || undefined);
  return tag(head, "title");
}
