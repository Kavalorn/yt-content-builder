import { publicUrlProblem } from "../../../../platform/net-guard";
import { ArticleError } from "./article";

export type FetchedPage = { url: string; status: number; type: string; bytes: Uint8Array };

/** Як браузер: частина сайтів віддає порожню сторінку всьому, що на нього не схоже. */
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";
/** Людина чекає відповіді біля кнопки. */
const TIMEOUT_MS = 15_000;
/** Більше — вже не стаття, а застосунок чи архів. */
const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 5;

/**
 * Завантаження чужої сторінки: лише публічні адреси, кожен крок переадресації
 * перевіряється окремо — «302 на 127.0.0.1» не пройде.
 */
export class SafePageFetcher {
  static async get(raw: string, signal: AbortSignal | undefined, headers: Record<string, string> = {}): Promise<FetchedPage> {
    let current = raw;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const url = await SafePageFetcher.assertPublic(current);
      const timeout = AbortSignal.timeout(TIMEOUT_MS);

      let res: Response;
      try {
        res = await fetch(url, {
          redirect: "manual",
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          headers: {
            "user-agent": USER_AGENT,
            accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5",
            "accept-language": "en-US,en;q=0.9,uk;q=0.8",
            ...headers,
          },
        });
      } catch (error) {
        if (signal?.aborted) throw error;
        throw new ArticleError(
          timeout.aborted ? `${url.hostname} не відповів за ${TIMEOUT_MS / 1000} с` : `${url.hostname} недоступний`,
        );
      }

      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        await res.body?.cancel().catch(() => {});
        current = new URL(location, url).toString();
        continue;
      }
      // Непрочитане тіло відмови тримало б з'єднання.
      if (!res.ok) await res.body?.cancel().catch(() => {});
      return {
        url: url.toString(),
        status: res.status,
        type: res.headers.get("content-type") ?? "",
        bytes: res.ok ? await SafePageFetcher.readBody(res) : new Uint8Array(),
      };
    }
    throw new ArticleError("забагато переадресацій");
  }

  static async json<T>(url: string, signal: AbortSignal | undefined): Promise<T> {
    const page = await SafePageFetcher.get(url, signal, { accept: "application/json" });
    if (page.status !== 200) throw SafePageFetcher.refused(page);
    try {
      return JSON.parse(SafePageFetcher.decode(page.bytes, page.type)) as T;
    } catch {
      throw new ArticleError(`${new URL(url).hostname} віддав не JSON`);
    }
  }

  /** `res.text()` читає все як UTF-8 — кодування беремо з заголовка або `<meta charset>`. */
  static decode(bytes: Uint8Array, type: string): string {
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
    const label =
      /charset=["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(head)?.[1] ?? "utf-8";
    try {
      return new TextDecoder(label).decode(bytes);
    } catch {
      return new TextDecoder().decode(bytes);
    }
  }

  static refused(page: FetchedPage): ArticleError {
    const host = new URL(page.url).hostname;
    if (page.status === 401 || page.status === 403) return new ArticleError(`${host} не віддає статтю ботам (${page.status})`);
    if (page.status === 404) return new ArticleError(`${host}: сторінки вже немає (404)`);
    if (page.status === 429) return new ArticleError(`${host} просить зачекати (429)`);
    return new ArticleError(`${host} відповів ${page.status}`);
  }

  private static async assertPublic(raw: string): Promise<URL> {
    const problem = await publicUrlProblem(raw);
    if (problem) throw new ArticleError(problem);
    return new URL(raw);
  }

  /** Тіло не довше за межу: решта просто не читається. */
  private static async readBody(res: Response): Promise<Uint8Array> {
    const reader = res.body?.getReader();
    if (!reader) return new Uint8Array();

    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.byteLength;
      if (size >= MAX_BYTES) {
        await reader.cancel().catch(() => {});
        break;
      }
    }

    const out = new Uint8Array(Math.min(size, MAX_BYTES));
    let at = 0;
    for (const chunk of chunks) {
      const part = chunk.subarray(0, out.length - at);
      out.set(part, at);
      at += part.length;
      if (at >= out.length) break;
    }
    return out;
  }
}
