import { Injectable } from "@nestjs/common";
import { sleep } from "../../../../../platform/runtime";
import type { Story } from "../news.repository";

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
 * Вікна за віком репозиторію — як у стрічки. Один запит «найзірковіші за два
 * тижні» віддавав ті самі тридцять; окремий запит на вікно дає верхівку
 * кожного віку, і вчорашній репозиторій потрапляє в стрічку того ж дня.
 */
const WINDOWS_DAYS = [1, 3, 7, 14];
const PER_WINDOW = 30;
/** Довше чекати на ліміт немає сенсу: наступний обхід однаково за годину. */
const MAX_WAIT_MS = 65_000;
const DAY_MS = 86_400_000;

const HEADERS = {
  // GitHub просить у цьому заголовку назву застосунку, а не браузера.
  "user-agent": "yt-content-builder",
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
};

/**
 * Репозиторії, які щойно з'явились і вже набирають зірки: новий інструмент
 * розходиться зірками за кілька днів до огляду. Вікна читаються по черзі —
 * GitHub просить не слати пошук паралельно.
 */
@Injectable()
export class GitHubReposFeed {
  async read(query: string, signal?: AbortSignal): Promise<Story[]> {
    const now = Date.now();
    const repos = new Map<number, Repo>();

    for (const days of WINDOWS_DAYS) {
      const since = new Date(now - days * DAY_MS).toISOString().replace(/\.\d{3}Z$/, "Z");
      const q = `${query ? `${query} ` : ""}created:>=${since}`;
      for (const repo of await this.search(q, signal)) repos.set(repo.id, repo);
    }

    return [...repos.values()].map((repo) => ({
      id: `github:${repo.id}`,
      sourceId: "github",
      // З `owner/repo` не видно, що воно робить, а збіг слів шукається по назві.
      title: repo.description ? `${repo.full_name} — ${repo.description}` : repo.full_name,
      url: repo.html_url,
      discussion: null,
      author: repo.owner?.login ?? null,
      publishedAt: Date.parse(repo.created_at),
      score: repo.stargazers_count,
      comments: null,
    }));
  }

  private async search(q: string, signal?: AbortSignal): Promise<Repo[]> {
    const url =
      `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}` +
      `&sort=stars&order=desc&per_page=${PER_WINDOW}`;

    for (let attempt = 0; ; attempt++) {
      const res = await fetch(url, { signal, headers: HEADERS });
      if (res.ok) return ((await res.json()) as { items?: Repo[] }).items ?? [];

      // Ліміт скидається щохвилини: раз почекати дешевше, ніж годину без GitHub.
      const wait = GitHubReposFeed.rateLimitWait(res);
      if (wait !== null && attempt === 0 && wait <= MAX_WAIT_MS) {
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

  /** `null` — відмовив не через ліміт. */
  private static rateLimitWait(res: Response, now = Date.now()): number | null {
    if (res.status !== 403 && res.status !== 429) return null;

    const after = Number(res.headers.get("retry-after") ?? Number.NaN);
    if (Number.isFinite(after)) return Math.max(0, after) * 1000;

    if (res.headers.get("x-ratelimit-remaining") === "0") {
      const reset = Number(res.headers.get("x-ratelimit-reset") ?? Number.NaN);
      return Number.isFinite(reset) ? Math.max(0, reset * 1000 - now) + 1000 : 60_000;
    }
    return null;
  }
}
