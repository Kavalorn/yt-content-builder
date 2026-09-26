import { Injectable } from "@nestjs/common";
import type { Story } from "../news.repository";
import { FeedHttp } from "./feed-http";

type HnHit = {
  objectID: string;
  title?: string;
  url?: string | null;
  points?: number | null;
  num_comments?: number | null;
  created_at_i?: number;
  author?: string;
};

/** `front_page` Algolia — те, що угорі просто зараз, а не «найкраще за добу». */
@Injectable()
export class HackerNewsFeed {
  async read(signal?: AbortSignal): Promise<Story[]> {
    const res = await FeedHttp.get("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=50", signal);
    const data = (await res.json()) as { hits?: HnHit[] };

    return (data.hits ?? [])
      .filter((hit) => hit.title && hit.created_at_i)
      .map((hit) => {
        const discussion = `https://news.ycombinator.com/item?id=${hit.objectID}`;
        return {
          id: `hn:${hit.objectID}`,
          sourceId: "hn",
          title: hit.title!,
          // Дописи без посилання (Ask HN) ведуть у саме обговорення.
          url: hit.url || discussion,
          discussion,
          author: hit.author ?? null,
          publishedAt: hit.created_at_i! * 1000,
          score: hit.points ?? 0,
          comments: hit.num_comments ?? 0,
        };
      });
  }
}
