import { Injectable } from "@nestjs/common";
import type { SourceRow, Story } from "../news.repository";
import { FeedHttp } from "./feed-http";
import { RssParser } from "./rss.parser";

export type FeedProbe = { title: string; items: number };

@Injectable()
export class RssFeed {
  async read(source: SourceRow, signal?: AbortSignal): Promise<Story[]> {
    const res = await FeedHttp.get(source.url, signal);
    return RssParser.items(await res.text()).map((item) => ({
      id: `${source.id}:${item.key}`,
      sourceId: source.id,
      title: item.title,
      url: item.url,
      discussion: null,
      author: item.author,
      publishedAt: item.publishedAt,
      // Стрічка не знає, чи матеріал зайшов, — тільки що він вийшов.
      score: null,
      comments: null,
    }));
  }

  /** Чи це взагалі стрічка — і як вона зветься. */
  async probe(url: string, signal?: AbortSignal): Promise<FeedProbe> {
    const xml = await (await FeedHttp.get(url, signal)).text();
    const items = RssParser.items(xml);
    if (items.length === 0) throw new Error("за цією адресою немає ні RSS, ні Atom — або стрічка порожня");
    return { title: RssParser.title(xml) ?? new URL(url).hostname, items: items.length };
  }
}
