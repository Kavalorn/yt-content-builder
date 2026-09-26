import { Injectable } from "@nestjs/common";

/** Фільтр «канали» в адресі видачі YouTube. */
const CHANNEL_FILTER = "EgIQAg%3D%3D";
/** Далі першої сторінки видачі йде вже не ніша, а все підряд. */
const MAX_CANDIDATES = 30;
const DATA_MARK = "var ytInitialData = ";
const CHANNEL_ID = /^UC[\w-]{20,}$/;

/**
 * Сторінка видачі YouTube, яку відкрила б людина: не Data API, тож не коштує
 * квоти. Дані сторінки лежать одним об'єктом у `<script>` — він живе роками,
 * на відміну від розмітки. Зламалась — порожній список, а не виняток.
 */
@Injectable()
export class YouTubeSearchPage {
  async channelIds(query: string, signal?: AbortSignal): Promise<string[]> {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=${CHANNEL_FILTER}`;
    try {
      const res = await fetch(url, {
        signal,
        headers: {
          // Без цих двох YouTube віддає сторінку-заглушку для застарілого браузера.
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36",
          "accept-language": "en-US,en;q=0.9",
        },
      });
      if (!res.ok) return [];
      const data = YouTubeSearchPage.initialData(await res.text());
      return data ? YouTubeSearchPage.collectIds(data).slice(0, MAX_CANDIDATES) : [];
    } catch {
      return [];
    }
  }

  private static initialData(html: string): unknown | null {
    const start = html.indexOf(DATA_MARK);
    if (start < 0) return null;
    const from = start + DATA_MARK.length;
    const end = html.indexOf(";</script>", from);
    if (end < 0) return null;
    try {
      return JSON.parse(html.slice(from, end));
    } catch {
      return null;
    }
  }

  /** Картки каналів у тому порядку, в якому вони йдуть у видачі. */
  private static collectIds(data: unknown): string[] {
    const ids = new Set<string>();
    const walk = (node: unknown) => {
      if (Array.isArray(node)) {
        for (const item of node) walk(item);
        return;
      }
      if (typeof node !== "object" || node === null) return;
      const record = node as Record<string, unknown>;
      const id = (record.channelRenderer as { channelId?: unknown } | undefined)?.channelId;
      if (typeof id === "string" && CHANNEL_ID.test(id)) ids.add(id);
      for (const value of Object.values(record)) walk(value);
    };
    walk(data);
    return [...ids];
  }
}
