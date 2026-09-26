import { Injectable } from "@nestjs/common";
import type { SourceKind, SourceRow, Story } from "../news.repository";
import { GitHubReposFeed } from "./github-repos.feed";
import { HackerNewsFeed } from "./hacker-news.feed";
import { LobstersFeed } from "./lobsters.feed";
import { RssFeed } from "./rss.feed";

/**
 * Читання джерел — без квоти YouTube. HN, Lobsters і GitHub мають оцінку
 * (скільки уваги зібрано), звичайні стрічки — лише свіжість. Reddit без
 * OAuth-застосунку віддає 403, тому його немає.
 */
@Injectable()
export class NewsFeedReader {
  constructor(
    private readonly hackerNews: HackerNewsFeed,
    private readonly lobsters: LobstersFeed,
    private readonly github: GitHubReposFeed,
    private readonly rss: RssFeed,
  ) {}

  read(source: SourceRow, signal?: AbortSignal): Promise<Story[]> {
    switch (source.kind as SourceKind) {
      case "hn":
        return this.hackerNews.read(signal);
      case "lobsters":
        return this.lobsters.read(signal);
      case "github":
        return this.github.read(source.url, signal);
      case "rss":
        return this.rss.read(source, signal);
      default:
        return Promise.reject(new Error(`невідомий вид джерела: ${source.kind}`));
    }
  }
}
