import { sleep } from "../../../../platform/runtime";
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
 * Вікна за віком репозиторію — ті самі, що й у стрічки: доба, три дні, тиждень,
 * два тижні.
 *
 * Один запит «найзірковіші за два тижні» щогодини віддавав ті самі тридцять:
 * новий репозиторій пробивався туди, лише набравши тисячу зірок, — на третій–
 * дев'ятий день, коли огляди вже знімають, а у вікні «доба» не лишалось нічого.
 * Окремий запит на кожне вікно дає верхівку кожного віку, і вчорашній
 * репозиторій із п'ятьмастами зірок потрапляє в стрічку того ж дня.
 */
const GITHUB_WINDOWS_DAYS = [1, 3, 7, 14];

const GITHUB_PER_WINDOW = 30;

const GITHUB_HEADERS = {
  // GitHub просить у цьому заголовку назву застосунку, а не браузера.
  "user-agent": "yt-content-builder",
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
};

/** Довше чекати на ліміт немає сенсу: наступний обхід однаково за годину. */
const GITHUB_MAX_WAIT_MS = 65_000;

/**
 * Скільки чекати, якщо GitHub відмовив через ліміт. `null` — відмовив не через нього.
 *
 * Ліміт пошуку без ключа — десять запитів на хвилину. Скільки лишилось до
 * скидання, GitHub каже сам: `retry-after` для вторинного ліміту, `x-ratelimit-*`
 * для основного.
 */
function githubWait(res: Response, now: number = Date.now()): number | null {
  if (res.status !== 403 && res.status !== 429) return null;

  const after = Number(res.headers.get("retry-after") ?? Number.NaN);
  if (Number.isFinite(after)) return Math.max(0, after) * 1000;

  if (res.headers.get("x-ratelimit-remaining") === "0") {
    const reset = Number(res.headers.get("x-ratelimit-reset") ?? Number.NaN);
    return Number.isFinite(reset) ? Math.max(0, reset * 1000 - now) + 1000 : 60_000;
  }
  return null;
}

async function searchRepos(q: string, signal?: AbortSignal): Promise<Repo[]> {
  const url =
    `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}` +
    `&sort=stars&order=desc&per_page=${GITHUB_PER_WINDOW}`;

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { signal, headers: GITHUB_HEADERS });
    if (res.ok) return ((await res.json()) as { items?: Repo[] }).items ?? [];

    // Ліміт скидається щохвилини: раз почекати дешевше, ніж годину стояти без
    // GitHub. Удруге не чекаємо — тоді це вже не випадковий збіг запитів.
    const wait = githubWait(res);
    if (wait !== null && attempt === 0 && wait <= GITHUB_MAX_WAIT_MS) {
      await sleep(wait);
      signal?.throwIfAborted();
      continue;
    }
    throw new Error(
      wait === null
        ? `api.github.com відповів ${res.status}`
        : "GitHub: вичерпано ліміт пошуку без ключа — наступний обхід спробує знову",
    );
  }
}

/**
 * Репозиторії, які щойно з'явились і вже набирають зірки.
 *
 * Окремий вид сигналу: новий інструмент розходиться зірками за кілька днів до
 * того, як про нього знімуть огляд. Оцінка тут — самі зірки; порівнюються вони
 * темпом, а не сумою (див. `domain/news/score`).
 *
 * Вікна читаються по черзі, а не разом: GitHub просить не слати пошукові
 * запити паралельно, і десять на хвилину чотирма послідовними не вичерпати.
 */
async function github(query: string, signal?: AbortSignal): Promise<Story[]> {
  const now = Date.now();
  const repos = new Map<number, Repo>();

  for (const days of GITHUB_WINDOWS_DAYS) {
    // Межа — з точністю до секунди: «за добу» означає останні 24 години, а не
    // з учорашньої опівночі.
    const since = new Date(now - days * 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
    const q = `${query ? `${query} ` : ""}created:>=${since}`;
    // Той самий репозиторій буває у верхівці кількох вікон — він один.
    for (const repo of await searchRepos(q, signal)) repos.set(repo.id, repo);
  }

  return [...repos.values()].map((repo) => ({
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
