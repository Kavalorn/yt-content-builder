import type { PeopleMedia, PeopleQuote } from "@ycb/contracts";

/**
 * Сторінка профілю X без входу — у пости.
 *
 * X малює профіль на сервері й кладе в HTML відповіді GraphQL, з яких його
 * намалював: `UserByScreenName` (хто це) і `UserOriginalsTimeline` (п'ять
 * останніх власних постів — без відповідей і репостів, плюс закріплений).
 * Кожна відповідь лежить рядком JSON у скрипті потоку TanStack:
 * `result:{kind:"Result.Ok",value:"{\"data\":…}"}`.
 *
 * Звідси й підхід: не шукати пости в розмітці, а дістати ці рядки й прочитати
 * як JSON. Розмітка міняється з кожним випуском інтерфейсу, а форма відповіді
 * GraphQL — та сама, яку їхній же клієнт читає.
 */

export type XProfile = {
  handle: string;
  name: string;
  avatar: string | null;
  followers: number | null;
  /** Опис профілю, t.co розгорнуті. `null` — людина його не писала. */
  bio: string | null;
  protected: boolean;
};

export type XPost = {
  /** Id поста на X. */
  id: string;
  url: string;
  text: string;
  publishedAt: number;
  pinned: boolean;
  quote: PeopleQuote | null;
  media: PeopleMedia[];
  likes: number | null;
  reposts: number | null;
  replies: number | null;
  quotes: number | null;
  bookmarks: number | null;
  views: number | null;
};

export type XPage = {
  profile: XProfile | null;
  /** `false` — таймлайна в сторінці немає зовсім: не порожній, а відсутній. */
  timeline: boolean;
  posts: XPost[];
};

type Json = Record<string, any>;

/** Рядок JSON усередині скрипту. Екранування в нього JS-ове — зазвичай сумісне з JSON. */
const VALUE = /value:"((?:[^"\\]|\\.)*)"/g;

const MEDIA_KIND: Record<string, PeopleMedia["kind"]> = { photo: "photo", video: "video", animated_gif: "gif" };

export class XProfileParser {
  static parse(html: string): XPage {
    let profile: XProfile | null = null;
    let instructions: Json[] | null = null;

    for (const response of XProfileParser.responses(html)) {
      const user = response?.data?.user_result_by_screen_name?.result;
      if (!user || typeof user !== "object") continue;
      profile ??= XProfileParser.profile(user);
      instructions ??= XProfileParser.instructions(user);
    }

    const posts: XPost[] = [];
    const seen = new Set<string>();
    for (const instruction of instructions ?? []) {
      const pinned = instruction.__typename === "TimelinePinEntry";
      const entries: Json[] = instruction.entries ?? (instruction.entry ? [instruction.entry] : []);
      for (const entry of entries) {
        for (const result of XProfileParser.entryTweets(entry)) {
          const post = XProfileParser.post(result, pinned);
          if (post && !seen.has(post.id)) {
            seen.add(post.id);
            posts.push(post);
          }
        }
      }
    }

    return { profile, timeline: instructions !== null, posts };
  }

  /** Усі вбудовані відповіді, які розібрались як JSON. */
  private static responses(html: string): Json[] {
    const out: Json[] = [];
    for (const match of html.matchAll(VALUE)) {
      const text = XProfileParser.unquote(match[1]!);
      if (text === null || !text.startsWith("{")) continue;
      try {
        out.push(JSON.parse(text) as Json);
      } catch {
        /* не JSON — інше значення потоку */
      }
    }
    return out;
  }

  /** Тіло рядкового літерала JS. `\xNN` у JSON немає — переписуємо на `\u00NN`. */
  private static unquote(body: string): string | null {
    try {
      return JSON.parse(`"${body.replace(/\\x([0-9a-fA-F]{2})/g, "\\u00$1")}"`) as string;
    } catch {
      return null;
    }
  }

  private static profile(user: Json): XProfile | null {
    const handle = user.core?.screen_name;
    if (typeof handle !== "string") return null;
    const description = user.profile_bio?.description;
    const bio =
      typeof description === "string"
        ? XProfileParser.expand(XProfileParser.entities(description), user.profile_bio?.entities?.description?.urls).trim()
        : "";
    return {
      handle,
      name: typeof user.core?.name === "string" ? user.core.name : handle,
      avatar: XProfileParser.avatar(user.avatar?.image_url),
      followers: XProfileParser.count(user.relationship_counts?.followers),
      bio: bio || null,
      protected: user.privacy?.protected === true,
    };
  }

  /**
   * Інструкції таймлайна профілю. Поле зветься за видом стрічки
   * (`profile_user_originals_timeline`), тож беремо будь-яке `*_timeline`.
   */
  private static instructions(user: Json): Json[] | null {
    for (const [key, value] of Object.entries(user)) {
      if (!key.endsWith("_timeline")) continue;
      const list = (value as Json)?.timeline?.instructions;
      if (Array.isArray(list)) return list as Json[];
    }
    return null;
  }

  /** Пости запису: звичайний рядок або модуль (гілка з кількох). Курсори — повз. */
  private static entryTweets(entry: Json): Json[] {
    const content = entry?.content;
    if (content?.__typename === "TimelineTimelineItem") {
      const result = content.content?.tweet_results?.result;
      return result ? [result] : [];
    }
    if (content?.__typename === "TimelineTimelineModule" && Array.isArray(content.items)) {
      return content.items.map((i: Json) => i?.item?.content?.tweet_results?.result).filter(Boolean);
    }
    return [];
  }

  /**
   * Сам пост із обгорток. `TweetWithVisibilityResults` — пост з обмеженнями
   * показу, усередині звичайний. `TweetPreviewDisplay` — пост лише для платних
   * підписників: без входу від нього тільки уривок, тож його немає.
   */
  private static unwrap(result: Json | undefined): Json | null {
    if (!result) return null;
    if (result.__typename === "TweetWithVisibilityResults") return XProfileParser.unwrap(result.tweet);
    return result.__typename === "Tweet" ? result : null;
  }

  private static post(result: Json, pinned: boolean): XPost | null {
    const tweet = XProfileParser.unwrap(result);
    if (!tweet) return null;
    const id = tweet.rest_id;
    const publishedAt = tweet.details?.created_at_ms;
    const handle = tweet.core?.user_results?.result?.core?.screen_name;
    if (typeof id !== "string" || typeof publishedAt !== "number" || typeof handle !== "string") return null;
    // Репост — чужі слова. Таймлайн «власних» їх і так не дає, але про всяк випадок.
    if (tweet.retweeted_tweet_results) return null;

    const counts = tweet.counts ?? {};
    return {
      id,
      url: `https://x.com/${handle}/status/${id}`,
      text: XProfileParser.text(tweet),
      publishedAt,
      pinned,
      quote: XProfileParser.quote(tweet.quoted_tweet_results?.result),
      media: XProfileParser.media(tweet.media_entities2),
      likes: XProfileParser.count(counts.favorite_count),
      reposts: XProfileParser.count(counts.retweet_count),
      replies: XProfileParser.count(counts.reply_count),
      quotes: XProfileParser.count(counts.quote_count),
      bookmarks: XProfileParser.count(counts.bookmark_count),
      views: XProfileParser.count(tweet.views?.count),
    };
  }

  private static quote(result: Json | undefined): PeopleQuote | null {
    const tweet = XProfileParser.unwrap(result);
    const user = tweet?.core?.user_results?.result?.core;
    if (!tweet || typeof tweet.rest_id !== "string" || typeof user?.screen_name !== "string") return null;
    return {
      name: typeof user.name === "string" ? user.name : user.screen_name,
      handle: user.screen_name,
      text: XProfileParser.text(tweet),
      url: `https://x.com/${user.screen_name}/status/${tweet.rest_id}`,
    };
  }

  /**
   * Повний текст. Довгий пост (понад 280 знаків) лежить окремо, у `note_tweet`,
   * а в `full_text` від нього лише початок. У звичайного видима частина —
   * `display_text_range`: за нею посилання t.co на прикріплене медіа.
   *
   * Межі рахуються в кодових точках (не в UTF-16 — інакше емодзі зсували б
   * кінець) і по тексту ще з сутностями: `&amp;` там п'ять знаків. Тому спершу
   * ріжемо, а розкодовуємо потім.
   */
  private static text(tweet: Json): string {
    const note = tweet.note_tweet?.note_tweet_results?.result;
    if (typeof note?.text === "string") {
      return XProfileParser.expand(XProfileParser.entities(note.text), note.entity_set?.urls ?? tweet.url_entities).trim();
    }

    const full = typeof tweet.details?.full_text === "string" ? tweet.details.full_text : "";
    const range = tweet.details?.display_text_range;
    const shown =
      Array.isArray(range) && typeof range[0] === "number" && typeof range[1] === "number"
        ? Array.from(full).slice(range[0], range[1]).join("")
        : full;
    return XProfileParser.expand(XProfileParser.entities(shown), tweet.url_entities).trim();
  }

  /** t.co — у справжню адресу. */
  private static expand(text: string, urls: unknown): string {
    if (!Array.isArray(urls)) return text;
    let out = text;
    for (const u of urls as Json[]) {
      if (typeof u?.url === "string" && typeof u?.expanded_url === "string") out = out.split(u.url).join(u.expanded_url);
    }
    return out;
  }

  /** X віддає текст із HTML-сутностями: `tips &amp; tricks`. */
  private static entities(text: string): string {
    return text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) =>
      name === "amp" ? "&" : name === "lt" ? "<" : name === "gt" ? ">" : name === "quot" ? '"' : "'",
    );
  }

  private static media(list: unknown): PeopleMedia[] {
    if (!Array.isArray(list)) return [];
    return (list as Json[]).flatMap((m) => {
      const kind = MEDIA_KIND[m?.type];
      return kind && typeof m.media_url_https === "string" ? [{ kind, thumb: m.media_url_https }] : [];
    });
  }

  /** `_normal` — 48 пікселів; `_bigger` — 73, якраз для рядка стрічки на щільному екрані. */
  private static avatar(url: unknown): string | null {
    return typeof url === "string" ? url.replace(/_normal(\.\w+)$/, "_bigger$1") : null;
  }

  /** Лічильники бувають числом, а перегляди — рядком. */
  private static count(value: unknown): number | null {
    const n = typeof value === "string" ? Number(value) : value;
    return typeof n === "number" && Number.isFinite(n) ? n : null;
  }
}
