import { Injectable } from "@nestjs/common";
import { ArticleError, type Article } from "./article";
import { HtmlText } from "./html-text";
import { SafePageFetcher } from "./safe-page.fetcher";

const HN_ITEM = /^https?:\/\/news\.ycombinator\.com\/item\?id=(\d+)/i;
const LOBSTERS_STORY = /^https?:\/\/lobste\.rs\/s\/(\w+)/i;
const HN_API = "https://hacker-news.firebaseio.com/v0/item";
const TOP_COMMENTS = 12;
const COMMENT_LIMIT = 900;

type HnItem = { title?: string; text?: string; kids?: number[]; dead?: boolean; deleted?: boolean };

type LobstersStory = {
  title?: string;
  description_plain?: string;
  comments?: { comment_plain?: string; depth?: number; is_deleted?: boolean; is_moderated?: boolean }[];
};

/** Обговорення на Hacker News і Lobsters: у «Ask HN» статті немає — зміст у пості й коментарях. */
@Injectable()
export class DiscussionReader {
  /** `null` — обговорення не там, де ми вміємо його читати. */
  read(url: string, signal?: AbortSignal): Promise<Article> | null {
    const hn = HN_ITEM.exec(url)?.[1];
    if (hn) return this.hackerNews(hn, signal);
    const lobsters = LOBSTERS_STORY.exec(url)?.[1];
    if (lobsters) return this.lobsters(lobsters, signal);
    return null;
  }

  /**
   * API самого HN, а не Algolia: там усе дерево коментарів, на гарячій темі —
   * мегабайти. Тут — пост і номери коментарів у порядку HN.
   */
  private async hackerNews(id: string, signal: AbortSignal | undefined): Promise<Article> {
    const story = await SafePageFetcher.json<HnItem | null>(`${HN_API}/${id}.json`, signal);
    if (!story) throw new ArticleError("Hacker News не знає такої новини");

    const kids = (story.kids ?? []).slice(0, TOP_COMMENTS);
    const comments = await Promise.all(
      kids.map((kid) => SafePageFetcher.json<HnItem | null>(`${HN_API}/${kid}.json`, signal).catch(() => null)),
    );

    return {
      kind: "thread",
      url: `https://news.ycombinator.com/item?id=${id}`,
      text: DiscussionReader.text(
        [story.title ?? "", story.text ? HtmlText.fragment(story.text) : ""].filter(Boolean).join("\n\n"),
        comments.flatMap((c) => (c?.text && !c.dead && !c.deleted ? [HtmlText.fragment(c.text)] : [])),
      ),
    };
  }

  private async lobsters(id: string, signal: AbortSignal | undefined): Promise<Article> {
    const story = await SafePageFetcher.json<LobstersStory>(`https://lobste.rs/s/${id}.json`, signal);
    const top = (story.comments ?? []).filter(
      (c) => c.depth === 0 && !c.is_deleted && !c.is_moderated && c.comment_plain?.trim(),
    );

    return {
      kind: "thread",
      url: `https://lobste.rs/s/${id}`,
      text: DiscussionReader.text(
        [story.title ?? "", story.description_plain ?? ""].filter(Boolean).join("\n\n"),
        top.slice(0, TOP_COMMENTS).map((c) => c.comment_plain!),
      ),
    };
  }

  private static text(post: string, comments: string[]): string {
    const parts = [post.trim()].filter(Boolean);
    if (comments.length) {
      parts.push(`Comments:\n${comments.map((c) => `- ${DiscussionReader.cut(c.replace(/\s*\n+\s*/g, " "))}`).join("\n")}`);
    }
    return parts.join("\n\n");
  }

  private static cut(text: string): string {
    return text.length <= COMMENT_LIMIT ? text : `${text.slice(0, COMMENT_LIMIT)}…`;
  }
}
