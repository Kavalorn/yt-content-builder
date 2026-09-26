import { Injectable } from "@nestjs/common";
import { renderPage } from "../../../../platform/browser";
import { ArticleError, type Article } from "./article";
import { DiscussionReader } from "./discussion.reader";
import { HtmlText } from "./html-text";
import { SafePageFetcher } from "./safe-page.fetcher";
import { TECHMEME, TechmemeCluster } from "./techmeme-cluster";

const GITHUB_REPO = /^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i;
const ARXIV_PDF = /^https?:\/\/(?:www\.)?arxiv\.org\/pdf\/([^?#]+?)(?:\.pdf)?(?:[?#].*)?$/i;
/** Скільки видань із кластера Techmeme пробувати, поки якесь не віддасть статтю. */
const TECHMEME_TRIES = 3;
const MIN_README = 80;

/**
 * Текст новини — з того місця, де він насправді лежить. Сторінку скачує
 * сервер, а не модель: так текст однаково доходить до будь-якої моделі, а
 * модель не отримує ні мережі, ні диска.
 */
@Injectable()
export class ArticleReader {
  constructor(private readonly discussions: DiscussionReader) {}

  async read(url: string, signal?: AbortSignal): Promise<Article> {
    if (TECHMEME.test(url)) return this.techmeme(url, signal);

    const thread = this.discussions.read(url, signal);
    if (thread) return thread;

    const repo = GITHUB_REPO.exec(url);
    if (repo) {
      const found = await this.readme(repo[1]!, repo[2]!, signal);
      if (found && found.text.length >= MIN_README) return found;
    }

    // PDF статті arXiv не прочитати, а сторінка з анотацією поруч — звичайний HTML.
    const arxiv = ARXIV_PDF.exec(url)?.[1];
    return this.page(arxiv ? `https://arxiv.org/abs/${arxiv}` : url, signal);
  }

  readThread(url: string, signal?: AbortSignal): Promise<Article | null> {
    return this.discussions.read(url, signal) ?? Promise.resolve(null);
  }

  /** Стаття, на яку посилається Techmeme, — або та сама новина в іншому виданні. */
  private async techmeme(url: string, signal: AbortSignal | undefined): Promise<Article> {
    const anchor = /#(a\w+)$/.exec(url)?.[1];
    if (!anchor) throw new ArticleError("у посиланні Techmeme немає мітки новини");

    const river = await SafePageFetcher.get(url.replace(/#.*$/, ""), signal);
    if (river.status !== 200) throw SafePageFetcher.refused(river);

    const links = TechmemeCluster.links(SafePageFetcher.decode(river.bytes, river.type), anchor);
    if (!links.length) throw new ArticleError("Techmeme не віддав посилання на статтю");

    let last: unknown = null;
    for (const link of links.slice(0, TECHMEME_TRIES)) {
      try {
        return await this.page(link, signal);
      } catch (error) {
        if (signal?.aborted) throw error;
        last = error;
      }
    }
    throw last instanceof Error ? last : new ArticleError("жодне видання не віддало статтю");
  }

  /** README сирим Markdown. `null` — README немає. */
  private async readme(owner: string, repo: string, signal: AbortSignal | undefined): Promise<Article | null> {
    const page = await SafePageFetcher.get(`https://api.github.com/repos/${owner}/${repo}/readme`, signal, {
      // GitHub просить у цьому заголовку назву застосунку, а не браузера.
      "user-agent": "yt-content-builder",
      accept: "application/vnd.github.raw",
      "x-github-api-version": "2022-11-28",
    });
    if (page.status === 404) return null;
    if (page.status !== 200) throw SafePageFetcher.refused(page);
    return {
      kind: "readme",
      url: `https://github.com/${owner}/${repo}`,
      text: HtmlText.markdownText(SafePageFetcher.decode(page.bytes, page.type)),
      title: `${owner}/${repo}`,
    };
  }

  private async page(url: string, signal: AbortSignal | undefined): Promise<Article> {
    const got = await SafePageFetcher.get(url, signal);
    if (got.status !== 200) throw SafePageFetcher.refused(got);

    const type = got.type.toLowerCase();
    const host = new URL(got.url).hostname;
    if (type.includes("pdf")) throw new ArticleError(`${host} віддає PDF — такого не читаю`);

    const raw = SafePageFetcher.decode(got.bytes, type);
    const html = type.includes("html") || (!type && /^\s*</.test(raw));
    if (!html && !type.startsWith("text/")) {
      throw new ArticleError(`${host} віддає не текст (${type || "без типу"})`);
    }

    const text = html ? HtmlText.readable(raw) : raw.trim();
    if (HtmlText.isReadable(text)) return { kind: "page", url: got.url, text, title: html ? HtmlText.headline(raw) : null };
    if (!html) throw new ArticleError(`${host}: на сторінці майже немає тексту`);
    return this.rendered(got.url, host, signal);
  }

  /** Оболонка, яку малює JavaScript: той самий вміст — очима браузера. */
  private async rendered(url: string, host: string, signal: AbortSignal | undefined): Promise<Article> {
    let why: string;
    try {
      const shown = await renderPage(url, { signal });
      const main = HtmlText.readable(shown.html);
      const best = HtmlText.isReadable(main) ? main : shown.text.trim();
      if (HtmlText.isReadable(best)) {
        return {
          kind: "page",
          url: shown.url,
          text: best,
          title: HtmlText.headline(shown.html) ?? (shown.title || null),
          rendered: true,
        };
      }
      why = "і в браузері на ній майже немає тексту";
    } catch (error) {
      if (signal?.aborted) throw error;
      why = `відкрити в браузері не вийшло: ${error instanceof Error ? error.message : String(error)}`;
    }
    throw new ArticleError(`${host}: на сторінці майже немає тексту — її малює JavaScript або пейвол; ${why}`);
  }
}
