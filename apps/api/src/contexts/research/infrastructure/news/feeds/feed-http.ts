const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";

export class FeedHttp {
  static async get(url: string, signal?: AbortSignal): Promise<Response> {
    const res = await fetch(url, {
      signal,
      headers: { "user-agent": USER_AGENT, "accept-language": "en-US,en;q=0.9" },
    });
    if (!res.ok) throw new Error(`${new URL(url).hostname} відповів ${res.status}`);
    return res;
  }
}
