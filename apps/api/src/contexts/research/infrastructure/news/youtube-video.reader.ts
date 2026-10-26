import { Injectable } from "@nestjs/common";
import { ArticleError } from "./article";
import { HtmlText } from "./html-text";
import { SafePageFetcher } from "./safe-page.fetcher";

const YOUTUBE_ID = [
  /^https?:\/\/(?:www\.|m\.|music\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]{11})/i,
  /^https?:\/\/youtu\.be\/([\w-]{11})/i,
  /^https?:\/\/(?:www\.|m\.)?youtube\.com\/(?:shorts|live|embed)\/([\w-]{11})/i,
];

/**
 * Плеєр YouTube для мобільних застосунків: віддає повний опис і доріжки
 * субтитрів, які відкриваються без ключа й токена. Доріжки зі сторінки відео
 * не годяться: з 2025-го YouTube просить до них PO-токен і віддає порожнє тіло.
 * Версії клієнтів YouTube колись перестане приймати — тоді наступний у списку.
 */
const PLAYER = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";
const CLIENTS = [
  {
    agent: "com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip",
    client: { clientName: "ANDROID", clientVersion: "20.10.38", androidSdkVersion: 34 },
  },
  {
    agent: "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3 like Mac OS X)",
    client: { clientName: "IOS", clientVersion: "20.10.4", deviceModel: "iPhone16,2" },
  },
];
const PLAYER_TIMEOUT_MS = 15_000;

/** Абзац субтитрів — хвилина відео з позначкою часу: видно, що де сказано і скільки на це пішло. */
const PARAGRAPH_SEC = 60;

const CUE = /<text start="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g;

type PlayerTrack = { baseUrl?: string; languageCode?: string; kind?: string };

type PlayerReply = {
  playabilityStatus?: { status?: string };
  videoDetails?: { shortDescription?: string; lengthSeconds?: string };
  captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: PlayerTrack[] } };
};

/** Що сказано у відео: текст субтитрів абзацами по хвилині. `auto` — розпізнані YouTube, а не написані. */
export type Captions = { text: string; language: string; auto: boolean };

export type VideoPage = {
  title: string;
  author: string | null;
  about: string | null;
  lengthSec: number | null;
  /** `null` — субтитрів немає або YouTube їх не віддав. */
  captions: Captions | null;
};

/**
 * Чуже відео: назва й автор — з oEmbed (без ключа й квоти), опис і субтитри —
 * з плеєра. Не відповів плеєр — опис з мета-тегу сторінки, коротший.
 */
@Injectable()
export class YouTubeVideoReader {
  /** `null` — це не відео YouTube. */
  static idOf(url: string): string | null {
    for (const re of YOUTUBE_ID) {
      const id = re.exec(url)?.[1];
      if (id) return id;
    }
    return null;
  }

  /** 446 → «7:26», 3588 → «59:48». */
  static clock(sec: number): string {
    const s = Math.floor(sec);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  async read(id: string, signal?: AbortSignal): Promise<VideoPage> {
    const watch = `https://www.youtube.com/watch?v=${id}`;
    const [card, player] = await Promise.all([
      SafePageFetcher.json<{ title?: string; author_name?: string }>(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`,
        signal,
      ).catch((error: unknown) => {
        if (error instanceof ArticleError && /404|401|403/.test(error.message)) {
          throw new ArticleError("YouTube не показує це відео — приватне, видалене чи з обмеженнями");
        }
        throw error;
      }),
      this.player(id, signal),
    ]);
    const title = card.title?.trim();
    if (!title) throw new ArticleError("YouTube не віддав назву відео");

    const length = Number(player?.videoDetails?.lengthSeconds);
    return {
      title,
      author: card.author_name?.trim() || null,
      about: player?.videoDetails?.shortDescription?.trim() || (await this.about(watch, signal)),
      lengthSec: length > 0 ? length : null,
      captions: player ? await this.captions(player, signal) : null,
    };
  }

  /**
   * Ручні субтитри точніші за розпізнані; англійські — бо й відео в нас
   * англомовні. Інакше — мовою, якою в ролику говорять: її знає доріжка `asr`.
   */
  static pickTrack(tracks: readonly PlayerTrack[]): PlayerTrack | null {
    const usable = tracks.filter((t) => t.baseUrl);
    const english = (t: PlayerTrack) => /^en\b/i.test(t.languageCode ?? "");
    const spoken = usable.find((t) => t.kind === "asr")?.languageCode;
    return (
      usable.find((t) => t.kind !== "asr" && english(t)) ??
      usable.find(english) ??
      usable.find((t) => t.kind !== "asr" && t.languageCode === spoken) ??
      usable.find((t) => t.kind === "asr") ??
      usable[0] ??
      null
    );
  }

  /** Субтитри `srv1` — у текст абзацами по хвилині, кожен з позначкою часу. */
  static transcript(xml: string): string {
    const paragraphs: string[] = [];
    let current: string[] = [];
    let since = -Infinity;
    for (const [, start, raw] of xml.matchAll(CUE)) {
      // Сутності тут подвоєні: «&amp;#39;» — спершу &amp;, потім апостроф.
      const words = HtmlText.decodeEntities(HtmlText.decodeEntities(raw!))
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!words) continue;
      const at = Number(start);
      if (at - since >= PARAGRAPH_SEC) {
        if (current.length > 0) paragraphs.push(current.join(" "));
        current = [`[${YouTubeVideoReader.clock(at)}]`];
        since = at;
      }
      current.push(words);
    }
    if (current.length > 0) paragraphs.push(current.join(" "));
    return paragraphs.join("\n\n");
  }

  /** Плеєр не відповів жоден — `null`: назва й автор є й без нього. */
  private async player(id: string, signal: AbortSignal | undefined): Promise<PlayerReply | null> {
    for (const { agent, client } of CLIENTS) {
      const timeout = AbortSignal.timeout(PLAYER_TIMEOUT_MS);
      try {
        const res = await fetch(PLAYER, {
          method: "POST",
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          headers: { "content-type": "application/json", "user-agent": agent, "accept-language": "en-US,en;q=0.9" },
          body: JSON.stringify({ context: { client: { ...client, hl: "en" } }, videoId: id }),
        });
        if (!res.ok) {
          await res.body?.cancel().catch(() => {});
          continue;
        }
        const reply = (await res.json()) as PlayerReply;
        if (reply.playabilityStatus?.status === "OK") return reply;
      } catch (error) {
        if (signal?.aborted) throw error;
      }
    }
    return null;
  }

  private async captions(player: PlayerReply, signal: AbortSignal | undefined): Promise<Captions | null> {
    const track = YouTubeVideoReader.pickTrack(player.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []);
    if (!track?.baseUrl) return null;
    try {
      const url = new URL(track.baseUrl);
      url.searchParams.set("fmt", "srv1");
      const got = await SafePageFetcher.get(url.toString(), signal, { accept: "text/xml,*/*;q=0.5" });
      if (got.status !== 200) return null;
      const text = YouTubeVideoReader.transcript(SafePageFetcher.decode(got.bytes, got.type));
      return text ? { text, language: track.languageCode ?? "", auto: track.kind === "asr" } : null;
    } catch (error) {
      if (signal?.aborted) throw error;
      return null;
    }
  }

  private async about(watch: string, signal: AbortSignal | undefined): Promise<string | null> {
    try {
      const got = await SafePageFetcher.get(watch, signal);
      // Згода на кукі в ЄС віддає свою сторінку — опису там немає.
      if (got.status !== 200 || !new URL(got.url).hostname.endsWith("youtube.com")) return null;
      const html = SafePageFetcher.decode(got.bytes, got.type);
      return HtmlText.meta(html, "og:description") ?? HtmlText.meta(html, "description");
    } catch (error) {
      if (signal?.aborted) throw error;
      return null;
    }
  }
}
