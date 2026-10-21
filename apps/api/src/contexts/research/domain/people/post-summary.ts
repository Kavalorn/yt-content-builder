/**
 * Що віддати моделі про пост людини, щоб скласти «коротко» й оцінити його під
 * канал. Промпт той самий, що в новин (`NewsSummaryRules`), лише текст — не
 * сторінка статті, а сам пост: з процитованим і сторінкою, якою автор
 * ділиться, бо в одному рядку твіту суті часто нема.
 */

/** Сторінки X — не те, чим автор ділиться: це той самий пост чи профіль. */
const X_HOSTS = new Set(["x.com", "twitter.com", "t.co", "mobile.twitter.com"]);

/** Скільки сторінки за посиланням віддавати: головне — сам пост. */
const PAGE_CHARS = 8_000;

const shorten = (text: string, limit: number) =>
  text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;

export class PostSummary {
  static readonly PAGE_CHARS = PAGE_CHARS;

  /** Заголовка в поста немає — його перший непорожній рядок. */
  static title(text: string): string {
    const first = text.split(/\r?\n/).find((line) => line.trim())?.trim() ?? "";
    return shorten(first, 120);
  }

  /** Перше посилання поза X — сторінка, якою автор ділиться. Немає — `null`. */
  static link(text: string): string | null {
    for (const match of text.matchAll(/https?:\/\/[^\s<>"'\])]+/g)) {
      const url = match[0].replace(/[.,;:!?]+$/, "");
      try {
        const host = new URL(url).hostname.replace(/^www\./, "");
        if (!X_HOSTS.has(host)) return url;
      } catch {
        // Не посилання — шукаємо далі.
      }
    }
    return null;
  }

  /** Пост, процитований і сторінка — кожне під своєю позначкою, щоб модель не плутала, хто що каже. */
  static text(
    post: { name: string; handle: string; text: string },
    quote: { name: string; handle: string; text: string } | null,
    page: { url: string; text: string } | null,
  ): string {
    const parts = [`Post by ${post.name} (@${post.handle}):\n${post.text}`];
    if (quote) parts.push(`Quoted post by ${quote.name} (@${quote.handle}):\n${quote.text}`);
    if (page) parts.push(`Linked page (${page.url}):\n${shorten(page.text, PAGE_CHARS)}`);
    return parts.join("\n\n");
  }

  /**
   * Що про пост уже видно на X: скільки йому годин і скільки уваги він
   * зібрав. Як і в новин, вірусність тоді оцінюється не лише з тексту.
   */
  static attention(
    post: { publishedAt: number; likes: number | null; views: number | null; replies: number | null; reposts: number | null },
    now: number,
  ): string {
    const hours = Math.max(0, Math.round((now - post.publishedAt) / 3_600_000));
    const age = hours < 48 ? `${hours} hours ago` : `${Math.round(hours / 24)} days ago`;
    const seen = [
      post.likes !== null && `${post.likes} likes`,
      post.reposts !== null && `${post.reposts} reposts`,
      post.replies !== null && `${post.replies} replies`,
      post.views !== null && `${post.views} views`,
    ].filter(Boolean);
    return seen.length ? `Published ${age}; so far on X: ${seen.join(", ")}.` : `Published ${age}.`;
  }
}
