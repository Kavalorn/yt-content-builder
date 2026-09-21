import { singleton } from "../../../../platform/singleton";

/**
 * Як це формулюють люди — підказки з рядка пошуку YouTube.
 *
 * Квоти не коштує НІЧОГО: це не Data API, а той самий ендпоінт, з якого
 * випадає список під полем пошуку. Тому ним можна користуватись скільки
 * завгодно, і саме він відповідає на питання, якого числа не дають: не «що
 * вистрілило», а «якими словами це шукають». Різниця між «claude code hooks»
 * і «як налаштувати хуки в claude code» — це різниця між назвою, яку знайдуть,
 * і назвою, яку не знайдуть.
 *
 * Джерело неофіційне, тож і ставлення до нього відповідне: впало — просто
 * немає підказок, а не помилка на пів екрана.
 */

const ENDPOINT = "https://suggestqueries.google.com/complete/search";

/** Підказки живуть довго: вони про звички пошуку, а не про сьогоднішні новини. */
const TTL_MS = 6 * 3_600_000;

type Cache = Map<string, { at: number; items: string[] }>;

const cache = singleton<Cache>("trends.suggest.v1", () => new Map());

export async function suggest(query: string, lang = "uk"): Promise<string[]> {
  const key = `${lang}:${query.trim().toLowerCase()}`;
  if (!key.split(":")[1]) return [];

  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.items;

  const url =
    `${ENDPOINT}?client=firefox&ds=yt&hl=${encodeURIComponent(lang)}` +
    `&q=${encodeURIComponent(query.trim())}`;

  try {
    const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
    if (!res.ok) return [];

    // Відповідь приходить як text/javascript, хоч усередині звичайний JSON:
    // `["запит", ["перша", "друга", …]]`.
    const parsed: unknown = JSON.parse(await res.text());
    const items = Array.isArray(parsed) && Array.isArray(parsed[1]) ? parsed[1] : [];

    const clean = items
      .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      .map((s) => s.trim())
      .slice(0, 12);

    cache.set(key, { at: Date.now(), items: clean });
    return clean;
  } catch {
    return [];
  }
}
