import { Injectable } from "@nestjs/common";
import { ArticleReader } from "../../infrastructure/news/article.reader";
import { YouTubeVideoReader } from "../../infrastructure/news/youtube-video.reader";

export type SourceText = {
  /** Де текст насправді: після переадресацій, у Techmeme — сама стаття. */
  url: string;
  title: string | null;
  text: string;
  via: "page" | "browser" | "readme" | "thread" | "video";
};

/** Текст джерела цілком — для сценарію. Відео YouTube — назва, автор і опис. */
@Injectable()
export class SourceTextReader {
  constructor(
    private readonly articles: ArticleReader,
    private readonly videos: YouTubeVideoReader,
  ) {}

  async read(url: string, signal?: AbortSignal): Promise<SourceText> {
    const id = YouTubeVideoReader.idOf(url);
    if (id) {
      const video = await this.videos.read(id, signal);
      const text = [
        `YouTube video: ${video.title}`,
        video.author ? `Channel: ${video.author}` : "",
        video.about ? `Description: ${video.about}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      return { url, title: video.title, text, via: "video" };
    }

    const article = await this.articles.read(url, signal);
    return {
      url: article.url,
      title: article.title ?? null,
      text: article.text,
      via: article.rendered ? "browser" : article.kind === "page" ? "page" : article.kind,
    };
  }
}
