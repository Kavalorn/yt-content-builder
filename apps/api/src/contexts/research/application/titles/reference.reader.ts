import { Injectable } from "@nestjs/common";
import type { ReadRef, RefLine } from "../../domain/titles/ideas";
import { ArticleReader } from "../../infrastructure/news/article.reader";
import { YouTubeVideoReader } from "../../infrastructure/news/youtube-video.reader";
import { TrendBoardService } from "../trends/trend-board.service";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Один рядок референсів — прочитаний. Невдача — не відмова, а позначка при ньому. */
@Injectable()
export class ReferenceReader {
  constructor(
    private readonly articles: ArticleReader,
    private readonly videos: YouTubeVideoReader,
    private readonly trends: TrendBoardService,
  ) {}

  async read(line: RefLine): Promise<ReadRef> {
    const base: ReadRef = { ...line, headline: null, text: null, video: null, failed: null };
    if (!line.url) return base;

    const id = YouTubeVideoReader.idOf(line.url);
    if (id) return this.video(base, id);

    try {
      const article = await this.articles.read(line.url);
      return { ...base, headline: article.title ?? null, text: article.text };
    } catch (error) {
      return { ...base, failed: message(error) };
    }
  }

  /** Відео з нашої дошки трендів ми вже знаємо — разом із тим, як воно зайшло. */
  private async video(base: ReadRef, id: string): Promise<ReadRef> {
    const known = this.trends.knownVideo(id);
    try {
      const page = await this.videos.read(id);
      return {
        ...base,
        headline: page.title,
        text: page.about,
        video: { channel: page.author ?? known?.channel ?? null, outlier: known?.outlier ?? null },
      };
    } catch (error) {
      return known
        ? { ...base, headline: known.title, video: { channel: known.channel, outlier: known.outlier } }
        : { ...base, failed: message(error) };
    }
  }
}
