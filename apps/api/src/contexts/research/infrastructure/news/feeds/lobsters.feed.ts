import { Injectable } from "@nestjs/common";
import type { Story } from "../news.repository";
import { FeedHttp } from "./feed-http";

type LobsterItem = {
  short_id: string;
  title: string;
  url?: string;
  score?: number;
  comment_count?: number;
  created_at: string;
  comments_url?: string;
  submitter_user?: string | { username?: string };
};

@Injectable()
export class LobstersFeed {
  async read(signal?: AbortSignal): Promise<Story[]> {
    const res = await FeedHttp.get("https://lobste.rs/hottest.json", signal);
    const items = (await res.json()) as LobsterItem[];

    return items
      .filter((item) => item.title && !Number.isNaN(Date.parse(item.created_at)))
      .map((item) => ({
        id: `lobsters:${item.short_id}`,
        sourceId: "lobsters",
        title: item.title,
        url: item.url || item.comments_url || "",
        discussion: item.comments_url ?? null,
        author:
          typeof item.submitter_user === "string" ? item.submitter_user : (item.submitter_user?.username ?? null),
        publishedAt: Date.parse(item.created_at),
        score: item.score ?? 0,
        comments: item.comment_count ?? 0,
      }))
      .filter((story) => story.url.length > 0);
  }
}
