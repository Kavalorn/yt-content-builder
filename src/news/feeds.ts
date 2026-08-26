import { parseFeed, feedTitle } from "./rss";
import type { SourceKind, SourceRow, Story } from "./store";

/**
 * Читання джерел. Жодне з них не коштує квоти YouTube — це не Data API.
 *
 * Види розділені не за форматом, а за тим, чи є в джерела ОЦІНКА. Hacker News,
 * Lobsters і GitHub кажуть, скільки уваги матеріал зібрав, і саме це робить їх
 * цінними: стрічка без оцінки повідомляє, що новина вийшла, а оцінка — що вона
 * зайшла. Через це у звичайних стрічок `score` порожній, і ранжуються вони
 * лише свіжістю.
 *
 * Reddit тут немає свідомо. Перевірено запитом: із цієї машини він віддає 403 і
 * на `.json`, і на `.rss` — без зареєстрованого OAuth-застосунку доступу немає.
 * Тихо додавати джерело, яке завжди падає, гірше, ніж не додавати його.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/122.0 Safari/537.36";

async function get(url: string, signal?: AbortSignal): Promise<Response> {
  const res = await fetch(url, {
    signal,
    headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} відповів ${res.status}`);
  return res;
}

// ── Hacker News ─────────────────────────────────────────────────────────────

type HnHit = {
  objectID: string;
  title?: string;
  url?: string | null;
  points?: number | null;
  num_comments?: number | null;
  created_at_i?: number;
  author?: string;
};

/**
 * Головна сторінка HN через пошук Algolia.
 *
 * `front_page` — це саме те, що зараз угорі, а не «найкраще за добу»: тема, яка
 * підіймається просто зараз, потрапляє сюди за години. Ключа не треба, ліміти
 * щедрі.
 */
async function hackerNews(signal?: AbortSignal): Promise<Story[]> {
  const res = await get(
    "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=50",
    signal,
  );
  const data = (await res.json()) as { hits?: HnHit[] };

  return (data.hits ?? [])
    .filter((hit) => hit.title && hit.created_at_i)
    .map((hit) => ({
      id: `hn:${hit.objectID}`,
      sourceId: "hn",
      title: hit.title!,
      // Дописи без посилання (Ask HN) ведуть у саме обговорення.
      url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      discussion: `https://news.ycombinator.com/item?id=${hit.objectID}`,
      author: hit.author ?? null,
      publishedAt: hit.created_at_i! * 1000,
      score: hit.points ?? 0,
      comments: hit.num_comments ?? 0,
    }));
}

// ── Lobsters ────────────────────────────────────────────────────────────────

type LobsterItem = {
  short_id: string;
  title: string;
  url?: string;
  score?: number;
  comment_count?: number;
  created_at: string;
  comments_url?: string;
  submitter_user?: string | { username?: string };
};

async function lobsters(signal?: AbortSignal): Promise<Story[]> {
  const res = await get("https://lobste.rs/hottest.json", signal);
  const items = (await res.json()) as LobsterItem[];

  return items
    .filter((item) => item.title && !Number.isNaN(Date.parse(item.created_at)))
    .map((item) => ({
      id: `lobsters:${item.short_id}`,
      sourceId: "lobsters",
      title: item.title,
      url: item.url || item.comments_url || "",
      discussion: item.comments_url ?? null,
      author:
        typeof item.submitter_user === "string"
          ? item.submitter_user
          : (item.submitter_user?.username ?? null),
      publishedAt: Date.parse(item.created_at),
      score: item.score ?? 0,
      comments: item.comment_count ?? 0,
    }))
    .filter((story) => story.url.length > 0);
}

// ── GitHub ──────────────────────────────────────────────────────────────────

type Repo = {
  id: number;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  created_at: string;
  owner?: { login?: string };
};

/**
 * Репозиторії, які щойно з'явились і вже набирають зірки.
 *
 * Окремий вид сигналу: новий інструмент розходиться зірками за кілька днів до
 * того, як про нього знімуть огляд. Оцінка тут — самі зірки.
 */
async function github(query: string, signal?: AbortSignal): Promise<Story[]> {
  const since = new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10);
  const q = `${query ? `${query} ` : ""}created:>${since}`;

  const res = await get(
    `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}` +
      `&sort=stars&order=desc&per_page=30`,
    signal,
  );
  const data = (await res.json()) as { items?: Repo[] };

  return (data.items ?? []).map((repo) => ({
    id: `github:${repo.id}`,
    sourceId: "github",
    // Опис тут важливіший за ім'я: з `owner/repo` не видно, що воно робить, а
    // збіг слів шукається саме по назві.
    title: repo.description ? `${repo.full_name} — ${repo.description}` : repo.full_name,
    url: repo.html_url,
    discussion: null,
    author: repo.owner?.login ?? null,
    publishedAt: Date.parse(repo.created_at),
    score: repo.stargazers_count,
    comments: null,
  }));
}

// ── звичайні стрічки ────────────────────────────────────────────────────────

async function rss(source: SourceRow, signal?: AbortSignal): Promise<Story[]> {
  const res = await get(source.url, signal);
  const items = parseFeed(await res.text());

  return items.map((item) => ({
    id: `${source.id}:${item.key}`,
    sourceId: source.id,
    title: item.title,
    url: item.url,
    discussion: null,
    author: item.author,
    publishedAt: item.publishedAt,
    // Стрічка не знає, чи матеріал зайшов, — тільки що він вийшов.
    score: null,
    comments: null,
  }));
}

// ── вхід ────────────────────────────────────────────────────────────────────

export async function readSource(source: SourceRow, signal?: AbortSignal): Promise<Story[]> {
  switch (source.kind as SourceKind) {
    case "hn":
      return hackerNews(signal);
    case "lobsters":
      return lobsters(signal);
    case "github":
      return github(source.url, signal);
    case "rss":
      return rss(source, signal);
    default:
      throw new Error(`невідомий вид джерела: ${source.kind}`);
  }
}

/** Чи це взагалі стрічка — і як вона зветься. Питається один раз, при додаванні. */
export async function probeFeed(
  url: string,
  signal?: AbortSignal,
): Promise<{ title: string; items: number }> {
  const res = await get(url, signal);
  const xml = await res.text();
  const items = parseFeed(xml);

  if (items.length === 0) {
    throw new Error("за цією адресою немає ні RSS, ні Atom — або стрічка порожня");
  }

  return { title: feedTitle(xml) ?? new URL(url).hostname, items: items.length };
}
