import { Injectable } from "@nestjs/common";
import { ArticleError } from "./article";
import { HtmlText } from "./html-text";
import { SafePageFetcher } from "./safe-page.fetcher";

const YOUTUBE_ID = [
  /^https?:\/\/(?:www\.|m\.|music\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]{11})/i,
  /^https?:\/\/youtu\.be\/([\w-]{11})/i,
  /^https?:\/\/(?:www\.|m\.)?youtube\.com\/(?:shorts|live|embed)\/([\w-]{11})/i,
];

export type VideoPage = { title: string; author: string | null; about: string | null };

/**
 * Назва, автор і опис чужого відео. Сторінку YouTube малює JavaScript, тож
 * назва й автор — з oEmbed (без ключа й квоти), а опис — з мета-тегу, якщо є.
 */
@Injectable()
export class YouTubeVideoReader {
  /** `null` — це не відео YouTube. */
  static idOf(url: string): string | null {
    for (const re of YOUTUBE_ID) {
      const id = re.exec(url)?.[1];
      if (id) return id;
    }
    return null;
  }

  async read(id: string, signal?: AbortSignal): Promise<VideoPage> {
    const watch = `https://www.youtube.com/watch?v=${id}`;
    const card = await SafePageFetcher.json<{ title?: string; author_name?: string }>(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`,
      signal,
    ).catch((error: unknown) => {
      if (error instanceof ArticleError && /404|401|403/.test(error.message)) {
        throw new ArticleError("YouTube не показує це відео — приватне, видалене чи з обмеженнями");
      }
      throw error;
    });
    const title = card.title?.trim();
    if (!title) throw new ArticleError("YouTube не віддав назву відео");

    return { title, author: card.author_name?.trim() || null, about: await this.about(watch, signal) };
  }

  private async about(watch: string, signal: AbortSignal | undefined): Promise<string | null> {
    try {
      const got = await SafePageFetcher.get(watch, signal);
      // Згода на кукі в ЄС віддає свою сторінку — опису там немає.
      if (got.status !== 200 || !new URL(got.url).hostname.endsWith("youtube.com")) return null;
      const html = SafePageFetcher.decode(got.bytes, got.type);
      return HtmlText.meta(html, "og:description") ?? HtmlText.meta(html, "description");
    } catch (error) {
      if (signal?.aborted) throw error;
      return null;
    }
  }
}
