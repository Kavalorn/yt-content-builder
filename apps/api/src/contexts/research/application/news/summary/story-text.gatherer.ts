import { Injectable } from "@nestjs/common";
import type { Article } from "../../../infrastructure/news/article";
import { ArticleReader } from "../../../infrastructure/news/article.reader";
import type { StoryRow } from "../../../infrastructure/news/news.repository";
import { ResearchError } from "../../research.error";

/** Менше тексту — переказувати нема чого. */
const MIN_TEXT = 120;

/**
 * Текст, з якого складати зміст: спершу стаття, а якщо сайт її не віддав —
 * обговорення на HN чи Lobsters, де суть зазвичай переказують у перших коментарях.
 */
@Injectable()
export class StoryTextGatherer {
  constructor(private readonly articles: ArticleReader) {}

  async gather(story: StoryRow): Promise<Article> {
    let failure: unknown = null;
    try {
      const article = await this.articles.read(story.url);
      if (article.text.length >= MIN_TEXT) return article;
    } catch (error) {
      failure = error;
    }

    if (story.discussion && story.discussion !== story.url) {
      try {
        const thread = await this.articles.readThread(story.discussion);
        if (thread && thread.text.length >= MIN_TEXT) return thread;
      } catch {
        // Показувати варто першу відмову — про саму статтю.
      }
    }

    const why = failure instanceof Error ? failure.message : "у статті замало тексту";
    throw new ResearchError(`не вдалося прочитати статтю: ${why}`, 502);
  }
}
