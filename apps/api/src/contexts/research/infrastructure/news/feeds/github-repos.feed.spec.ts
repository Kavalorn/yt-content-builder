import { afterEach, describe, expect, it, vi } from "vitest";
import { GitHubReposFeed } from "./github-repos.feed";
import type { SourceRow } from "../news.repository";

/**
 * GitHub — єдине джерело, яке читається кількома запитами й упирається в
 * ліміт: десять пошуків на хвилину без ключа. Сам GitHub тут підмінений —
 * перевіряється не він, а те, що ми в нього питаємо і як переживаємо відмову.
 */

const NOW = Date.now();
const DAY = 86_400_000;

const GITHUB: SourceRow = {
  id: "github",
  kind: "github",
  title: "Нові репозиторії GitHub",
  url: "",
  addedAt: NOW,
  checkedAt: null,
  median: null,
  sample: 0,
  error: null,
};

const repo = (id: number, stars: number, ageDays: number) => ({
  id,
  full_name: `someone/repo-${id}`,
  html_url: `https://github.com/someone/repo-${id}`,
  description: id % 2 ? `інструмент ${id}` : null,
  stargazers_count: stars,
  created_at: new Date(NOW - ageDays * DAY).toISOString(),
  owner: { login: "someone" },
});

type Reply = { status?: number; headers?: Record<string, string>; items?: unknown[] };

/** GitHub відповідає по черзі тим, що дали; повертає, про що його питали. */
function githubAnswers(replies: Reply[]): string[] {
  const asked: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: string | URL | Request) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname !== "api.github.com") throw new Error(`тест не чекав запиту до ${url}`);
    asked.push(url.searchParams.get("q") ?? "");

    const reply = replies.shift() ?? { items: [] };
    const status = reply.status ?? 200;
    const body = status >= 400 ? { message: "API rate limit exceeded" } : { items: reply.items ?? [] };
    return new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json", ...reply.headers },
    });
  });
  return asked;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("нові репозиторії GitHub", () => {
  it("читаються чотирма вікнами — від доби до двох тижнів, і повтор одного репозиторію не дублюється", async () => {
    const asked = githubAnswers([
      { items: [repo(1, 600, 0.9), repo(2, 90, 0.2)] },
      { items: [repo(1, 600, 0.9), repo(3, 1_800, 2.5)] },
      { items: [repo(3, 1_800, 2.5), repo(4, 6_000, 6)] },
      { items: [repo(4, 6_000, 6), repo(5, 20_000, 12)] },
    ]);

    const stories = await new GitHubReposFeed().read(GITHUB.url);

    // Межа — з точністю до секунди, а не день: «за добу» — останні 24 години.
    const since = (days: number) => new Date(NOW - days * DAY).toISOString().replace(".000Z", "Z");
    expect(asked).toEqual([1, 3, 7, 14].map((days) => `created:>=${since(days)}`));

    expect(stories.map((s) => s.id).sort()).toEqual([
      "github:1",
      "github:2",
      "github:3",
      "github:4",
      "github:5",
    ]);
    expect(stories.find((s) => s.id === "github:1")).toMatchObject({
      sourceId: "github",
      title: "someone/repo-1 — інструмент 1",
      url: "https://github.com/someone/repo-1",
      score: 600,
      comments: null,
    });
  });

  it("ліміт на хвилину — одне очікування й повтор, а не година без GitHub", async () => {
    const asked = githubAnswers([
      { status: 403, headers: { "x-ratelimit-remaining": "0", "retry-after": "0" } },
      { items: [repo(1, 600, 0.9)] },
    ]);

    const stories = await new GitHubReposFeed().read(GITHUB.url);

    // Перше вікно — двічі, решта — по разу.
    expect(asked).toHaveLength(5);
    expect(asked[1]).toBe(asked[0]);
    expect(stories.map((s) => s.id)).toEqual(["github:1"]);
  });

  it("ліміт удруге поспіль — уже не випадковий збіг: помилка, без третьої спроби", async () => {
    const asked = githubAnswers([
      { status: 429, headers: { "retry-after": "0" } },
      { status: 429, headers: { "retry-after": "0" } },
    ]);

    await expect(new GitHubReposFeed().read(GITHUB.url)).rejects.toThrow(/ліміт пошуку/);
    expect(asked).toHaveLength(2);
  });

  it("ліміт надовго — зрозуміла помилка одразу, без очікування", async () => {
    const reset = String(Math.round(NOW / 1000) + 3_600);
    const asked = githubAnswers([
      { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": reset } },
    ]);

    await expect(new GitHubReposFeed().read(GITHUB.url)).rejects.toThrow(/ліміт пошуку/);
    expect(asked).toHaveLength(1);
  });

  it("відмова не через ліміт — зі статусом і без повтору", async () => {
    const asked = githubAnswers([{ status: 403 }]);

    await expect(new GitHubReposFeed().read(GITHUB.url)).rejects.toThrow("api.github.com відповів 403");
    expect(asked).toHaveLength(1);
  });
});
